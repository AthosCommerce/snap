import 'whatwg-fetch';
import { v4 as uuidv4 } from 'uuid';

import { AutocompleteStore, Product } from '@athoscommerce/snap-store-mobx';
import type { AutocompleteStoreConfig } from '@athoscommerce/snap-store-mobx';
import { UrlManager, QueryStringTranslator, reactLinker } from '@athoscommerce/snap-url-manager';
import { Tracker } from '@athoscommerce/snap-tracker';
import { EventManager } from '@athoscommerce/snap-event-manager';
import { Profiler } from '@athoscommerce/snap-profiler';
import { Logger } from '@athoscommerce/snap-logger';
import { AutocompleteController, INPUT_DELAY as _INPUT_DELAY } from './AutocompleteController';
import { waitFor } from '@testing-library/preact';

import { MockClient } from '@athoscommerce/snap-shared';
import deepmerge from 'deepmerge';
import { AutocompleteRequestModelSearchSourceEnum } from '@athoscommerce/snapi-types';

const KEY_ENTER = 13;
const KEY_ESCAPE = 27;
const INPUT_DELAY = _INPUT_DELAY + 10;

const acConfigBase = {
	id: 'ac',
	selector: '#search_query',
	action: '',
	globals: {
		suggestions: { count: 4 },
		search: {
			query: {},
		},
		pagination: { pageSize: 6 },
	},
	settings: {
		initializeFromUrl: true,
		syncInputs: false,
		facets: { trim: true },
	},
};

let acConfig: AutocompleteStoreConfig = {
	id: 'ac',
	selector: '',
};

let urlManager = new UrlManager(new QueryStringTranslator({ queryParameter: 'search_query' }), reactLinker);
let services = { urlManager };
const globals = { siteId: 'ga9kq2' };
const badArgs = [
	{
		client: {},
		store: new AutocompleteStore(acConfig, services),
		urlManager,
		eventManager: new EventManager(),
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: {},
		urlManager,
		eventManager: new EventManager(),
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(acConfig, services),
		urlManager: {},
		eventManager: new EventManager(),
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(acConfig, services),
		urlManager,
		eventManager: { events: null, fire: null, on: null },
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(acConfig, services),
		urlManager,
		eventManager: {
			events: null,
			fire: null,
			on: function () {
				return;
			},
		},
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(acConfig, services),
		urlManager,
		eventManager: new EventManager(),
		profiler: {},
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(acConfig, services),
		urlManager,
		eventManager: new EventManager(),
		profiler: {
			setNamespace: function () {
				return;
			},
			create: null,
		},
		logger: new Logger(),
		tracker: new Tracker(globals),
	},
	{
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(acConfig, services),
		urlManager,
		eventManager: new EventManager(),
		profiler: new Profiler(),
		logger: {},
		tracker: new Tracker(globals),
	},
];

// mocks fetch so beacon client does not make network requests
jest.spyOn(global.window, 'fetch').mockImplementation(() => Promise.resolve({ status: 200, json: () => Promise.resolve({}) } as Response));

describe('Autocomplete Controller', () => {
	beforeEach(() => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = Object.assign({}, acConfigBase); // reset config
		acConfig.id = uuidv4().split('-').join('');

		urlManager = new UrlManager(new QueryStringTranslator({ queryParameter: 'search_query' }), reactLinker);
		services = { urlManager };
	});
	badArgs.forEach((args, index) => {
		it(`fails with bad constructor args ${index}`, () => {
			expect(() => {
				// @ts-ignore
				new AutocompleteController(acConfig, args);
			}).toThrow();
		});
	});

	it.each([
		{ name: 'by default', beacon: undefined, expected: undefined },
		{ name: 'when beacon is disabled', beacon: { enabled: false }, expected: false },
		{ name: 'when beacon.enabled is null', beacon: { enabled: null as unknown as boolean }, expected: false },
		{ name: 'when beacon.enabled is undefined', beacon: { enabled: undefined as unknown as boolean }, expected: false },
	])('passes tracking.beacon: $expected to the client $name', async ({ beacon, expected }) => {
		if (beacon) acConfig = { ...acConfig, beacon };

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		const autocompletefn = jest.spyOn(controller.client, 'autocomplete');

		await controller.init();
		controller.urlManager = controller.urlManager.reset().set('query', 'wh');
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.wh' });

		await controller.search();

		expect(autocompletefn).toHaveBeenCalledTimes(1);
		expect(autocompletefn.mock.calls[0][0]?.tracking?.beacon).toBe(expected);
	});

	it('has results after search method called', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		// calling init to ensure event timings line up for asserting loading and loaded states
		await controller.init();

		const query = 'wh';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.wh' });
		const searchPromise = controller.search();

		expect(controller.store.loaded).toBe(false);
		expect(controller.store.loading).toBe(true);

		await searchPromise;

		expect(controller.store.loaded).toBe(true);
		expect(controller.store.loading).toBe(false);

		expect(controller.store.results.length).toBeGreaterThan(0);
		expect(controller.store.results.length).toBe(acConfig.globals!.pagination!.pageSize);
		expect(controller.store.terms.length).toBe(acConfig.globals!.suggestions!.count);
	});

	it('has no results if query is blank', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		controller.init();

		const query = '';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.blank' });
		await controller.search();

		await waitFor(() => {
			expect(controller.store.results.length).toBe(0);
		});
	});

	it('unbinds inputs', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();

		controller.unbind();

		let inputEl: HTMLInputElement | null;

		await waitFor(() => {
			inputEl = document.querySelector(controller.config.selector);
			expect(inputEl).toBeDefined();
		});

		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();
		inputEl!.dispatchEvent(new Event('input'));
		expect(controller.urlManager.state.query).toBe(undefined);
	});

	it('can opt out of binding input event', async () => {
		const bindingConfig = deepmerge(acConfig, { settings: { bind: { input: false } } });

		const controller = new AutocompleteController(bindingConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(bindingConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();

		let inputEl: HTMLInputElement | null;

		await waitFor(() => {
			inputEl = document.querySelector(controller.config.selector);
			expect(inputEl).toBeDefined();
		});

		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();
		inputEl!.dispatchEvent(new Event('input'));
		expect(controller.urlManager.state.query).toBe(undefined);
	});

	it('can bind to input after input has been focused', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		await controller.init();
		const setFocusedfn = jest.spyOn(controller, 'setFocused');

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();

		expect(controller.urlManager.state.query).toBe(undefined);
		expect(setFocusedfn).toHaveBeenCalledTimes(0);

		await controller.bind();
		expect(setFocusedfn).toHaveBeenCalledTimes(1);

		setFocusedfn.mockClear();
	});

	it('trims facets (settings.facets.trim)', async () => {
		// settings.facets.trim is true by default

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		controller.init();

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		await waitFor(() => {
			expect(controller.store.results.length).toBeGreaterThan(0);
			const facetsWithValues = controller.store.facets.filter((facet) => facet.values?.length != 0);
			expect(facetsWithValues.length).toBe(controller.store.facets.length);
		});
	});

	it('syncs inputs (settings.syncInputs)', async () => {
		acConfig.settings!.syncInputs = true;
		acConfig.selector = '.ss-ac';
		document.body.innerHTML = '<div><input type="text" class="ss-ac"/><input type="text" class="ss-ac"/></div>';

		const inputEl1: HTMLInputElement = document.querySelectorAll('.ss-ac')[0] as HTMLInputElement;
		const inputEl2: HTMLInputElement = document.querySelectorAll('.ss-ac')[1] as HTMLInputElement;

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		const query = 'bumpers';
		inputEl1.value = query;
		// inputEl1.focus();
		inputEl1.dispatchEvent(new Event('input'));

		await waitFor(() => {
			expect(inputEl1.value).toBe(query);
			expect(inputEl2.value).toBe(query);
		});
	});

	it('closes autocomplete via `setFocused` call when the document click events are made', async () => {
		acConfig.selector = '.ss-ac';
		document.body.innerHTML = '<div class="click-me"><input type="text" class="ss-ac"/></div>';

		const inputEl: HTMLInputElement = document.querySelectorAll('.ss-ac')[0] as HTMLInputElement;

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const setFocusedSpy = jest.spyOn(controller, 'setFocused');

		await controller.bind();
		const query = 'bumpers';
		inputEl.value = query;
		inputEl.dispatchEvent(new Event('input'));

		document.querySelector('.click-me')?.dispatchEvent(new Event('click', { bubbles: true }));

		expect(setFocusedSpy).toHaveBeenCalled();
	});

	it('disables document click (settings.disableClickOutside)', async () => {
		acConfig.selector = '.ss-ac';
		document.body.innerHTML = '<div class="click-me"><input type="text" class="ss-ac"/></div>';

		const config = {
			...acConfig,
			settings: {
				...acConfig.settings,
				disableClickOutside: true,
			},
		};

		const inputEl: HTMLInputElement = document.querySelectorAll('.ss-ac')[0] as HTMLInputElement;

		const controller = new AutocompleteController(config, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const setFocusedSpy = jest.spyOn(controller, 'setFocused');

		await controller.bind();
		const query = 'bumpers';
		inputEl.value = query;
		inputEl.dispatchEvent(new Event('input'));

		document.querySelector('.click-me')?.dispatchEvent(new Event('click', { bubbles: true }));

		expect(setFocusedSpy).not.toHaveBeenCalled();
	});

	it('does not serialize other form input elements normally (settings.serializeForm)', async () => {
		document.body.innerHTML =
			'<div><form action="/search.html"><input type="hidden" name="view" value="shop"/><input type="text" id="search_query"/></form></div>';

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		// set mockClient data
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.wh' });

		await controller.bind();

		const inputElem: HTMLInputElement = document.getElementById('search_query') as HTMLInputElement;

		const query = 'wh';

		inputElem.focus();
		inputElem.value = query;

		await waitFor(() => {
			expect(controller.store.loaded).toBe(true);
			expect(controller.store.loading).toBe(false);
		});

		expect(controller.urlManager.state.query).toBe(query);
		expect(controller.store.state.input).toBe(query);
		expect(controller.store.state.url.href).toBe('http://localhost/search.html?search_query=white');
	});

	it('serializes other form input elements (settings.serializeForm)', async () => {
		document.body.innerHTML =
			'<div><form action="/search.html"><input type="hidden" name="view" value="shop"/><input type="text" id="search_query"/></form></div>';

		const serializeConfig = {
			...acConfig,
			settings: {
				serializeForm: true,
			},
		};

		const controller = new AutocompleteController(serializeConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(serializeConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		// set mockClient data
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.wh' });

		await controller.bind();

		const inputElem: HTMLInputElement = document.getElementById('search_query') as HTMLInputElement;

		const query = 'wh';

		inputElem.focus();
		inputElem.value = query;

		await waitFor(() => {
			expect(controller.store.loaded).toBe(true);
			expect(controller.store.loading).toBe(false);
		});

		expect(controller.urlManager.state.query).toBe(query);
		expect(controller.store.state.input).toBe(query);
		expect(controller.store.state.url.href).toBe('http://localhost/search.html?view=shop&search_query=white');
	});

	it('can set personalization cart param', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const items = ['product123', 'product456'];
		controller.tracker.cookies.cart.add(items);
		expect(controller.params.personalization!.cart).toEqual(items.join(','));
	});

	it('can set personalization lastViewed param', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const product = { sku: 'product123' };
		controller.tracker.track.product.view(product);

		expect(controller.params.personalization!.lastViewed).toEqual(product.sku);
	});

	it('can set personalization lastSearches param with the most recent term first', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		controller.tracker.cookies.searched.clear();
		controller.tracker.cookies.searched.add(['shoes']);
		controller.tracker.cookies.searched.add(['boots']);

		expect(controller.params.personalization!.lastSearches).toEqual('boots,shoes');

		controller.tracker.cookies.searched.clear();
	});

	it('sets personalization lastSearches param for the siteId in the controller globals', async () => {
		const config: AutocompleteStoreConfig = { ...acConfig, globals: { siteId: 'at5678' } };
		const controller = new AutocompleteController(config, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(config, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		controller.tracker.cookies.searched.clear();
		controller.tracker.cookies.searched.clear('at5678');
		controller.tracker.cookies.searched.add(['boots'], 'at5678');
		controller.tracker.cookies.searched.add(['shoes']);

		expect(controller.params.personalization!.lastSearches).toEqual('boots');

		controller.tracker.cookies.searched.clear();
		controller.tracker.cookies.searched.clear('at5678');
	});

	it('can set personalization shopper param', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const shopper = { id: 'user123' };
		controller.tracker.track.shopper.login(shopper);

		expect(controller.params.personalization!.shopper).toEqual(shopper.id);
	});

	it('can set search input param from state', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const inputValue = 'test query';
		controller.store.state.input = inputValue;

		expect(controller.params.search?.input).toEqual(inputValue);
	});

	it('can set search source param from state', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const sourceValue = 'input' as AutocompleteRequestModelSearchSourceEnum;
		controller.store.state.source = sourceValue;

		expect(controller.params.search?.source).toEqual(sourceValue);
	});

	it('includes both input and source params in search request', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.init();

		const query = 'wh';
		const sourceValue = 'input' as AutocompleteRequestModelSearchSourceEnum;
		controller.store.state.input = query;
		controller.store.state.source = sourceValue;
		controller.urlManager = controller.urlManager.reset().set('query', query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.wh' });

		const params = controller.params;

		expect(params.search?.input).toEqual(query);
		expect(params.search?.source).toEqual(sourceValue);
	});

	it('resets inputs', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		const query = 'bumpers';
		inputEl!.value = query;

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		expect(inputEl!.value).toBe(query);

		const storeResetfn = jest.spyOn(controller.store, 'reset');

		await controller.reset();

		expect(storeResetfn).toHaveBeenCalledTimes(1);
		expect(inputEl!.value).toBe('');

		storeResetfn.mockClear();
	});

	it('looses focus on escKey', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);

		inputEl!.focus();

		expect(document.activeElement).toBe(inputEl);

		const setFocusedfn = jest.spyOn(controller, 'setFocused');
		inputEl!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ESCAPE }));

		expect(setFocusedfn).toHaveBeenCalledTimes(1);

		expect(document.activeElement).not.toBe(inputEl);
		expect(document.activeElement).toBe(document.body);

		setFocusedfn.mockClear();
	});

	it('looses focus on document click', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		let inputEl: HTMLInputElement | null;

		await waitFor(() => {
			inputEl = document.querySelector(controller.config.selector);
			expect(inputEl!).toBeDefined();
		});

		inputEl!.focus();
		expect(document.activeElement).toBe(inputEl!);
		const setFocusedfn = jest.spyOn(controller, 'setFocused');

		inputEl!.dispatchEvent(new Event('click', { bubbles: true })); // should not loose focus
		expect(setFocusedfn).not.toHaveBeenCalled();
		await waitFor(() => {
			expect(controller.store.state.focusedInput).toBe(inputEl!);
		});
		expect(document.activeElement).toBe(inputEl!);

		const divEl = document.querySelector('div');
		divEl!.dispatchEvent(new Event('click', { bubbles: true }));

		expect(setFocusedfn).toHaveBeenCalledTimes(2);
		expect(controller.store.state.focusedInput).toBe(undefined);

		setFocusedfn.mockClear();
	});

	it('can use addToCart', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		const eventfn = jest.spyOn(controller.eventManager, 'fire');

		await controller.addToCart([controller.store.results[0] as Product, controller.store.results[1] as Product]);

		expect(eventfn).toHaveBeenCalledWith('addToCart', { controller, products: [controller.store.results[0], controller.store.results[1]] });
	});

	it('passes quickView override through track.product methods and addToCart to beacon events', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		const impressionfn = jest.spyOn(controller.tracker.events.autocomplete, 'impression');
		const clickThroughfn = jest.spyOn(controller.tracker.events.autocomplete, 'clickThrough');
		const addToCartfn = jest.spyOn(controller.tracker.events.autocomplete, 'addToCart');

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		const results = controller.store.results;

		controller.track.product.impression(results[0], { quickView: true });
		controller.track.product.clickThrough(new MouseEvent('click'), results[0], { quickView: true });
		controller.track.product.addToCart(results[0] as Product, { quickView: true });
		await controller.addToCart(results[1] as Product, { quickView: true });

		const withQuickView = expect.objectContaining({ data: expect.objectContaining({ quickView: true }) });
		expect(impressionfn).toHaveBeenCalledWith(withQuickView);
		expect(clickThroughfn).toHaveBeenCalledWith(withQuickView);
		expect(addToCartfn).toHaveBeenNthCalledWith(1, withQuickView);
		expect(addToCartfn).toHaveBeenNthCalledWith(2, withQuickView);

		controller.track.product.clickThrough(new MouseEvent('click'), results[2]);
		expect(clickThroughfn).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.not.objectContaining({ quickView: true }) }));

		controller.tracker.cookies.cart.clear();
		impressionfn.mockClear();
		clickThroughfn.mockClear();
		addToCartfn.mockClear();
	});

	it('dedupes quickView impressions separately from regular impressions', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		const impressionfn = jest.spyOn(controller.tracker.events.autocomplete, 'impression');

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		const result = controller.store.results[0];

		// a regular impression must not suppress the quickview impression (and vice versa)
		controller.track.product.impression(result);
		controller.track.product.impression(result, { quickView: true });
		expect(impressionfn).toHaveBeenCalledTimes(2);
		expect(impressionfn).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ quickView: true }) }));

		// repeat impressions of either kind are deduped
		controller.track.product.impression(result, { quickView: true });
		controller.track.product.impression(result);
		expect(impressionfn).toHaveBeenCalledTimes(2);

		impressionfn.mockClear();
	});

	it('awaits addToCart middleware completion', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		let resolveFire = () => {};
		const firePromise = new Promise<void>((resolve) => {
			resolveFire = resolve;
		});

		const eventfn = jest.spyOn(controller.eventManager, 'fire').mockImplementation(async () => {
			await firePromise;
		});

		let settled = false;
		const addToCartPromise = controller.addToCart([controller.store.results[0] as Product, controller.store.results[1] as Product]).then(() => {
			settled = true;
		});

		await Promise.resolve();
		expect(settled).toBe(false);

		resolveFire();
		await addToCartPromise;

		expect(settled).toBe(true);
		expect(eventfn).toHaveBeenCalledWith('addToCart', { controller, products: [controller.store.results[0], controller.store.results[1]] });
	});

	it('can submit with form', async () => {
		document.body.innerHTML = '<div><form action="/search.html"><input type="text" id="search_query"></form></div>';
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);

		const query = 'bumpers';
		inputEl!.value = query;

		const form = inputEl!.form;
		const beforeSubmitfn = jest.spyOn(controller.eventManager, 'fire');

		jest.useFakeTimers({ doNotFake: ['performance'] });
		try {
			form?.dispatchEvent(new Event('submit', { bubbles: true }));
			// waitFor cannot assert the negative cases below, so elapse INPUT_DELAY on the fake clock instead
			await jest.advanceTimersByTimeAsync(INPUT_DELAY);
		} finally {
			jest.runOnlyPendingTimers();
			jest.useRealTimers();
		}

		expect(beforeSubmitfn).toHaveBeenCalledWith('beforeSubmit', {
			controller,
			input: inputEl!,
		});

		beforeSubmitfn.mockClear();
	});

	it('can opt out of submit event', async () => {
		document.body.innerHTML = '<div><form action="/search.html"><input type="text" id="search_query"></form></div>';

		const bindingConfig = deepmerge(acConfig, { settings: { bind: { submit: false } } });

		const controller = new AutocompleteController(bindingConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(bindingConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);

		const query = 'bumpers';
		inputEl!.value = query;

		const form = inputEl!.form;
		const beforeSubmitfn = jest.spyOn(controller.eventManager, 'fire');
		const handlerSubmitfn = jest.spyOn(controller.handlers.input, 'formSubmit');

		jest.useFakeTimers({ doNotFake: ['performance'] });
		try {
			form?.dispatchEvent(new Event('submit', { bubbles: true }));
			// waitFor cannot assert the negative cases below, so elapse INPUT_DELAY on the fake clock instead
			await jest.advanceTimersByTimeAsync(INPUT_DELAY);
		} finally {
			jest.runOnlyPendingTimers();
			jest.useRealTimers();
		}

		expect(beforeSubmitfn).not.toHaveBeenCalledWith('beforeSubmit', {
			controller,
			input: inputEl!,
		});

		expect(handlerSubmitfn).not.toHaveBeenCalled();

		beforeSubmitfn.mockClear();
	});

	it('can opt out of submit event (with no form)', async () => {
		const bindingConfig = deepmerge(acConfig, { action: '/search', settings: { bind: { submit: false } } });

		const controller = new AutocompleteController(bindingConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(bindingConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });

		const beforeSubmitfn = jest.spyOn(controller.eventManager, 'fire');
		const enterKeyfn = jest.spyOn(controller.handlers.input, 'enterKey');
		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);

		const query = 'bumpers';
		inputEl!.value = query;

		jest.useFakeTimers({ doNotFake: ['performance'] });
		try {
			inputEl!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

			// waitFor cannot assert the negative cases below, so elapse INPUT_DELAY on the fake clock instead
			await jest.advanceTimersByTimeAsync(INPUT_DELAY);
		} finally {
			jest.runOnlyPendingTimers();
			jest.useRealTimers();
		}

		expect(beforeSubmitfn).not.toHaveBeenCalledWith('beforeSubmit', {
			controller,
			input: inputEl!,
		});

		expect(enterKeyfn).not.toHaveBeenCalled();

		beforeSubmitfn.mockClear();
	});

	it('logs a warning when input is outside a form and no action is configured', async () => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const warnFn = jest.spyOn(controller.log, 'warn');

		await controller.bind();

		expect(warnFn).toHaveBeenCalledWith(
			expect.stringContaining(
				"Missing form action url! Input element is not inside a <form> and no 'action' URL is configured. Enter key will not submit. Set the 'action' url in the config to enable submission."
			),
			expect.any(HTMLInputElement)
		);

		warnFn.mockClear();
	});

	it('adds fallback query', async () => {
		document.body.innerHTML = '<div><form action="/search.html"><input type="text" id="search_query"></form></div>';
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'corrected', siteId: '8uyt2m' });

		await controller.bind();

		const query = 'dresss';
		let inputEl: HTMLInputElement | null;

		await waitFor(() => {
			inputEl = document.querySelector(controller.config.selector);
			expect(inputEl).toBeDefined();
		});

		const form = inputEl!.form;

		inputEl!.focus();
		inputEl!.value = query;

		await controller.search();

		const beforeSubmitfn = jest.spyOn(controller.eventManager, 'fire');
		form?.dispatchEvent(new Event('submit', { bubbles: true }));

		await waitFor(() => {
			expect(window.location.href).toContain(`search_query=${query}`);
			const fallbackInputEl: HTMLInputElement | null = form!.querySelector('input[name="fallbackQuery"]');
			expect(fallbackInputEl!).toBeDefined();
			expect(fallbackInputEl!.value).toBe(controller.store.search.correctedQuery?.string);
		});

		beforeSubmitfn!.mockClear();
	});

	it('will submit with fallbackQuery query', async () => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = {
			...acConfig,
			selector: '#search_query',
			action: '/search',
			settings: {
				initializeFromUrl: true,
			},
		};

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'spellCorrection', siteId: '8uyt2m' });

		const query = 'rumper';
		controller.urlManager = controller.urlManager.set('query', query);

		await controller.bind();
		const inputEl: HTMLInputElement = document.querySelector(controller.config.selector)!;
		expect(inputEl).toBeDefined();

		inputEl.value = query;

		await controller.search();
		expect(controller.store.terms.length).toBeGreaterThan(0);

		// @ts-ignore
		delete window.location;
		window.location = {
			...window.location,
			href: '', // jest does not support window location changes
		} as unknown as string & Location;

		inputEl.focus();
		inputEl.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		await waitFor(() => {
			expect(window.location.href).toContain(`search_query=${query}`);
			expect(window.location.href).toContain(`fallbackQuery=${controller.store.search.correctedQuery?.string}`);
		});
	});

	it('can redirect url when redirect is included in merchandising response', async () => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = {
			...acConfig,
			selector: '#search_query',
			action: '/search',
			settings: {
				redirects: {
					merchandising: true,
				},
			},
		};

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'redirect', siteId: '8uyt2m' });

		const query = 'romper';
		controller.urlManager = controller.urlManager.set('query', query);

		await controller.bind();
		const inputEl: HTMLInputElement = document.querySelector(controller.config.selector)!;
		expect(inputEl).toBeDefined();

		inputEl.value = query;
		inputEl.dispatchEvent(new Event('input', { bubbles: true }));

		await controller.search();
		expect(controller.store.terms.length).toBeGreaterThan(0);

		// @ts-ignore
		delete window.location;
		window.location = {
			...window.location,
			href: '', // jest does not support window location changes
		} as unknown as string & Location;

		inputEl.focus();
		inputEl.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		await waitFor(() => {
			expect(window.location.href).toContain('https://athoscommerce.com/?redirect');
		});
	});

	it('will not redirect when the previous search included a redirect in merchandising response', async () => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = {
			...acConfig,
			selector: '#search_query',
			action: '/search',
			settings: {
				redirects: {
					merchandising: true,
				},
			},
		};

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'redirect', siteId: '8uyt2m' });

		const query = 'romper';
		controller.urlManager = controller.urlManager.set('query', query);

		await controller.bind();
		const inputEl: HTMLInputElement = document.querySelector(controller.config.selector)!;
		expect(inputEl).toBeDefined();

		inputEl.value = query;
		inputEl.dispatchEvent(new Event('input', { bubbles: true }));

		await controller.search();
		expect(controller.store.terms.length).toBeGreaterThan(0);

		// @ts-ignore
		delete window.location;
		window.location = {
			...window.location,
			href: '', // jest does not support window location changes
		} as unknown as string & Location;

		expect(controller.store.merchandising.redirect).toBe('https://athoscommerce.com/?redirect');
		// change the input to a new query
		inputEl.value = 'dress';
		inputEl.dispatchEvent(new Event('input', { bubbles: true }));
		expect(controller.store.merchandising.redirect).toBe('');

		inputEl.focus();
		inputEl.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		await waitFor(() => {
			expect(window.location.href).toContain('/search?search_query=dress');
		});
	});

	it('can redirect url when singleResult', async () => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = {
			...acConfig,
			selector: '#search_query',
			action: '/search',
			settings: {
				redirects: {
					singleResult: true,
				},
			},
		};

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'singleResult', siteId: '8uyt2m' });

		const query = 'dress';
		controller.urlManager = controller.urlManager.set('query', query);

		await controller.bind();
		const inputEl: HTMLInputElement = document.querySelector(controller.config.selector)!;
		expect(inputEl).toBeDefined();

		inputEl.value = query;

		await controller.search();
		expect(controller.store.results.length).toBe(1);

		// @ts-ignore
		delete window.location;
		window.location = {
			...window.location,
			href: '', // jest does not support window location changes
		} as unknown as string & Location;

		inputEl.focus();
		inputEl.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		await waitFor(() => {
			expect(window.location.href).toContain(controller.store.results[0].mappings.core!.url);
		});
	});

	it('can redirect url when singleResult & banners', async () => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = {
			...acConfig,
			selector: '#search_query',
			action: '/search',
			settings: {
				redirects: {
					singleResult: true,
				},
			},
		};

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'singleResultWithBanner', siteId: '8uyt2m' });

		const query = 'dress';
		controller.urlManager = controller.urlManager.set('query', query);

		await controller.bind();
		const inputEl: HTMLInputElement = document.querySelector(controller.config.selector)!;
		expect(inputEl).toBeDefined();

		inputEl.value = query;

		await controller.search();

		// @ts-ignore
		delete window.location;
		window.location = {
			...window.location,
			href: '', // jest does not support window location changes
		} as unknown as string & Location;

		inputEl.focus();
		inputEl.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		const filteredResults = controller.store.results.filter((result) => result.type == 'product');

		await waitFor(() => {
			expect(window.location.href).toContain(filteredResults[0].mappings.core!.url);
		});
	});

	it('tests bind method without form (using config.action)', async () => {
		acConfig = {
			...acConfig,
			action: '/search',
		};

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		let inputEl: HTMLInputElement | null;

		await waitFor(() => {
			inputEl = document.querySelector(controller.config.selector);
			expect(inputEl!).toBeDefined();
		});

		const setFocusedfn = jest.spyOn(controller, 'setFocused');
		const storeResetfn = jest.spyOn(controller.store, 'reset');
		const urlManagerResetfn = jest.spyOn(controller.urlManager, 'reset');
		// reset() should not be called input exists
		inputEl!.focus();
		inputEl!.value = 'wh';

		await waitFor(() => {
			expect(storeResetfn).not.toHaveBeenCalled();
			expect(urlManagerResetfn).not.toHaveBeenCalled();
			expect(setFocusedfn).toHaveBeenCalledTimes(1);
		});

		// reset() to be called when input is blank
		inputEl!.dispatchEvent(new Event('focus'));
		inputEl!.value = '';

		await waitFor(() => {
			expect(storeResetfn).toHaveBeenCalled();
			expect(urlManagerResetfn).toHaveBeenCalled();
			expect(setFocusedfn).toHaveBeenCalledTimes(2);
		});

		// setFocused to be called if body clicked
		document.querySelector('body')!.dispatchEvent(new Event('click', { bubbles: true }));

		await waitFor(() => {
			expect(setFocusedfn).toHaveBeenCalledTimes(3);
		});

		//@ts-ignore
		delete window.location;
		window.location = {
			...window.location,
			href: '', // jest does not support window location changes
		} as unknown as string & Location;

		inputEl!.value = 'wh';
		inputEl!.focus();
		inputEl!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		await waitFor(() => {
			expect(window.location.href).toBe(`${acConfig.action}?search_query=${inputEl!.value}`);
		});

		setFocusedfn.mockClear();
		storeResetfn.mockClear();
		urlManagerResetfn.mockClear();
	});

	it('logs error if middleware throws in beforeSearch', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		const middleware = jest.fn(() => {
			throw new Error('middleware error');
		});
		const event = 'beforeSearch';
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const logErrorfn = jest.spyOn(controller.log, 'error');

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();

		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(logErrorfn).toHaveBeenCalledWith(`error in '${event}' middleware`);
		});

		logErrorfn.mockClear();
	});

	it('logs error if middleware throws in afterSearch', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		const middleware = jest.fn(() => {
			throw new Error('middleware error');
		});
		const event = 'afterSearch';
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const logErrorfn = jest.spyOn(controller.log, 'error');

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();
		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(logErrorfn).toHaveBeenCalledWith(`error in '${event}' middleware`);
		});

		logErrorfn.mockClear();
	});

	it('logs error if middleware throws in afterStore', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		const middleware = jest.fn(() => {
			throw new Error('middleware error');
		});
		const event = 'afterStore';
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const logErrorfn = jest.spyOn(controller.log, 'error');

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		await controller.search();
		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(logErrorfn).toHaveBeenCalledWith(`error in '${event}' middleware`);
		});

		logErrorfn.mockClear();
	});

	it('logs error if middleware throws in focusChange', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const middleware = jest.fn(() => {
			throw new Error('middleware error');
		});
		const event = 'focusChange';
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const logErrorfn = jest.spyOn(controller.log, 'error');

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();

		await controller.bind();
		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(logErrorfn).toHaveBeenCalledWith(`error in '${event}' middleware`);
		});

		logErrorfn.mockClear();
	});

	it(`tests focusChange middleware err handled`, async function () {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const middleware = jest.fn(() => {
			return false; // return false to stop middleware
		});
		const event = 'focusChange';
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const spy = jest.spyOn(controller.log, 'warn');

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();

		await controller.bind();
		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(spy).toHaveBeenCalledWith(`'${event}' middleware cancelled`);
		});
		spy.mockClear();
	});

	const events = ['beforeSearch', 'afterSearch', 'afterStore'];
	events.forEach((event) => {
		it(`tests ${event} middleware err handled`, async function () {
			const controller = new AutocompleteController(acConfig, {
				client: new MockClient(globals, {}),
				store: new AutocompleteStore(acConfig, services),
				urlManager,
				eventManager: new EventManager(),
				profiler: new Profiler(),
				logger: new Logger(),
				tracker: new Tracker(globals),
			});

			const query = 'bumpers';
			controller.urlManager = controller.urlManager.reset().set('query', query);
			expect(controller.urlManager.state.query).toBe(query);

			const middleware = jest.fn(() => {
				return false; // return false to stop middleware
			});
			controller.on(event, middleware);

			expect(middleware).not.toHaveBeenCalled();

			const spy = jest.spyOn(controller.log, 'warn');

			(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
			await controller.search();
			await waitFor(() => {
				expect(middleware).toHaveBeenCalledTimes(1);
				expect(spy).toHaveBeenCalledWith(`'${event}' middleware cancelled`);
			});

			spy.mockClear();
		});
	});

	it('logs error if middleware throws in beforeSubmit when submit with form', async () => {
		document.body.innerHTML = '<div><form action="/search.html"><input type="text" id="search_query"></form></div>';
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		// let inputEl: HTMLInputElement | null;
		const query = 'bumpers';
		const middleware = jest.fn(() => {
			throw new Error('middleware error');
		});
		const event = 'beforeSubmit';
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement | null;
		inputEl!.focus();
		inputEl!.value = query;

		const logErrorfn = jest.spyOn(controller.log, 'error');
		const form = inputEl!.form;
		form?.dispatchEvent(new Event('submit', { bubbles: true }));

		await waitFor(() => {
			expect(middleware).toHaveBeenCalled();
			expect(logErrorfn).toHaveBeenCalledWith(`error in '${event}' middleware`);
		});

		logErrorfn.mockClear();
	});

	it('tests beforeSubmit middleware err handled using form', async () => {
		document.body.innerHTML = '<div><form action="/search.html"><input type="text" id="search_query"></form></div>';
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();
		const middleware = jest.fn(() => {
			return false; // return false to stop middleware
		});
		const event = 'beforeSubmit';
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'autocomplete.query.bumpers' });
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement | null;
		const query = 'bumpers';
		inputEl!.focus();
		inputEl!.value = query;

		const spy = jest.spyOn(controller.log, 'warn');

		const form = inputEl!.form;
		form?.dispatchEvent(new Event('submit', { bubbles: true }));

		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(spy).toHaveBeenCalledWith(`'${event}' middleware cancelled`);
		});
		spy.mockClear();
	});

	it('logs error if middleware throws in beforeSubmit using enter key', async () => {
		acConfig.action = '/search.html';

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();

		const middleware = jest.fn(() => {
			throw new Error('middleware error');
		});
		const event = 'beforeSubmit';
		const logErrorfn = jest.spyOn(controller.log, 'error');
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();
		inputEl!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));
		await waitFor(() => {
			expect(middleware).toHaveBeenCalled();
			expect(logErrorfn).toHaveBeenCalledWith(`error in '${event}' middleware`);
		});
		logErrorfn.mockClear();
	});

	it('tests beforeSubmit middleware err handled using enter key', async () => {
		acConfig.action = '/search.html';

		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		await controller.bind();

		const middleware = jest.fn(() => {
			return false; // return false to stop middleware
		});
		const event = 'beforeSubmit';
		const spy = jest.spyOn(controller.log, 'warn');
		controller.on(event, middleware);

		expect(middleware).not.toHaveBeenCalled();

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		const query = 'bumpers';
		inputEl!.value = query;
		inputEl!.focus();
		inputEl!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: KEY_ENTER }));

		await waitFor(() => {
			expect(middleware).toHaveBeenCalledTimes(1);
			expect(spy).toHaveBeenCalledWith(`'${event}' middleware cancelled`);
		});
		spy.mockClear();
	});

	it('logs error if 429', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const handleError = jest.spyOn(controller, 'handleError');
		const error = new Error('Too many requests try again later');
		controller.client.autocomplete = jest.fn(() => {
			throw { err: error, fetchDetails: { status: 429, url: 'test.com' } };
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		await controller.search();

		await waitFor(() => {
			expect(controller.store.error).toStrictEqual({
				code: 429,
				type: 'warning',
				message: 'Too many requests try again later',
			});
			expect(handleError).toHaveBeenCalledWith(error, { status: 429, url: 'test.com' });
			handleError.mockClear();
		});
	});

	it('logs error if 500', async () => {
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		const handleError = jest.spyOn(controller, 'handleError');

		const error = new Error('Invalid Search Request or Service Unavailable');
		controller.client.autocomplete = jest.fn(() => {
			throw { err: error, fetchDetails: { status: 500, url: 'test.com' } };
		});

		const query = 'bumpers';
		controller.urlManager = controller.urlManager.reset().set('query', query);
		expect(controller.urlManager.state.query).toBe(query);

		await controller.search();

		await waitFor(() => {
			expect(controller.store.error).toStrictEqual({
				code: 500,
				type: 'error',
				message: 'Invalid Search Request or Service Unavailable',
			});
			expect(handleError).toHaveBeenCalledWith(error, { status: 500, url: 'test.com' });
			handleError.mockClear();
		});
	});

	it('can search trending terms', async () => {
		acConfig.settings!.trending = {
			limit: 5,
			showResults: true,
		};
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});

		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'default', siteId: '8uyt2m' });

		const searchTrendingfn = jest.spyOn(controller, 'searchTrending');
		const trendingfn = jest.spyOn(controller.client, 'trending');

		await controller.bind();
		await waitFor(() => {
			expect(searchTrendingfn).toHaveBeenCalledTimes(1);
			expect(trendingfn).toHaveBeenCalledTimes(1);
			expect(controller.store.trending.length).toBeGreaterThan(0);
			// first trending term should be active upon focus
			expect(controller.store.trending[0].active).toBe(false);
		});

		const inputEl: HTMLInputElement | null = document.querySelector(controller.config.selector);
		inputEl!.focus();

		await waitFor(() => {
			expect(controller.store.trending[0].active).toBe(true);
		});

		// test retrieving trending terms from storage
		await controller.searchTrending();

		await waitFor(() => {
			expect(searchTrendingfn).toHaveBeenCalledTimes(2);
			expect(trendingfn).toHaveBeenCalledTimes(1); // should not have been called again
		});

		searchTrendingfn.mockClear();
		trendingfn.mockClear();
	});

	describe('submit handling', () => {
		const query = 'dresss';

		// mock responses: 'corrected' corrects the query to 'dress', 'default' carries no corrected query
		const createController = (config: AutocompleteStoreConfig, mockResponse: 'corrected' | 'default' = 'corrected') => {
			const controller = new AutocompleteController(config, {
				client: new MockClient(globals, {}),
				store: new AutocompleteStore(config, services),
				urlManager,
				eventManager: new EventManager(),
				profiler: new Profiler(),
				logger: new Logger(),
				tracker: new Tracker(globals),
			});
			(controller.client as MockClient).mockData.updateConfig({ autocomplete: mockResponse, siteId: '8uyt2m' });

			return controller;
		};

		// own settings object - earlier tests mutate the settings object shared through acConfigBase
		const formConfig = (settings: AutocompleteStoreConfig['settings'] = {}) => ({
			...acConfig,
			selector: '#search_query',
			action: '',
			settings: { initializeFromUrl: true, ...settings },
		});

		// waitFor cannot assert the negative cases, so elapse the submit delay on the fake clock instead
		const dispatchAndSettle = async (target: EventTarget, event: Event) => {
			jest.useFakeTimers({ doNotFake: ['performance'] });
			try {
				target.dispatchEvent(event);
				await jest.advanceTimersByTimeAsync(INPUT_DELAY);
			} finally {
				jest.runOnlyPendingTimers();
				jest.useRealTimers();
			}
		};

		const beforeSubmitCalls = (fire: jest.SpyInstance) => fire.mock.calls.filter(([event]) => event == 'beforeSubmit').length;

		let formSubmitSpy: jest.SpyInstance;
		// count only this form's submits - earlier tests can still have a pending submit on their own (detached) form
		const submitsOf = (form: HTMLFormElement) => formSubmitSpy.mock.contexts.filter((context) => context === form).length;

		beforeEach(() => {
			document.body.innerHTML = '<div><form action="/search.html"><input type="text" id="search_query"></form></div>';
			formSubmitSpy = jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined);
		});

		afterEach(() => {
			formSubmitSpy.mockRestore();
		});

		it('ignores a form submit while disableSubmit is true', async () => {
			const controller = createController(formConfig({ disableSubmit: true }));
			controller.urlManager = controller.urlManager.set('query', query);
			await controller.bind();
			await controller.search();
			expect(controller.store.search.correctedQuery?.string).toBe('dress');

			const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement;
			inputEl.value = query;
			const form = inputEl.form!;
			const fire = jest.spyOn(controller.eventManager, 'fire');

			const event = new Event('submit', { bubbles: true, cancelable: true });
			await dispatchAndSettle(form, event);

			expect(event.defaultPrevented).toBe(false);
			expect(form.querySelector('input[name="fallbackQuery"]')).toBeNull();
			expect(beforeSubmitCalls(fire)).toBe(0);
			expect(submitsOf(form)).toBe(0);
		});

		it('ignores the enter key while disableSubmit is true', async () => {
			document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
			const controller = createController({ ...formConfig({ disableSubmit: true }), action: '/search' });
			controller.urlManager = controller.urlManager.set('query', query);
			await controller.bind();
			await controller.search();
			expect(controller.store.search.correctedQuery?.string).toBe('dress');

			// @ts-ignore - jsdom does not support navigation, so window.location is replaced for the test
			delete window.location;
			window.location = { ...window.location, href: '' } as unknown as string & Location;

			const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement;
			inputEl.value = query;
			const fire = jest.spyOn(controller.eventManager, 'fire');

			const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode: KEY_ENTER });
			await dispatchAndSettle(inputEl, event);

			expect(event.defaultPrevented).toBe(false);
			expect(window.location.href).toBe('');
			expect(beforeSubmitCalls(fire)).toBe(0);
		});

		it('reads disableSubmit on every submit, so it can change after bind', async () => {
			const controller = createController(formConfig());
			controller.urlManager = controller.urlManager.set('query', query);
			await controller.bind();
			await controller.search();

			const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement;
			inputEl.value = query;
			const form = inputEl.form!;
			const fire = jest.spyOn(controller.eventManager, 'fire');

			expect(controller.config.settings?.disableSubmit).toBeUndefined();

			controller.config.settings!.disableSubmit = true;
			await dispatchAndSettle(form, new Event('submit', { bubbles: true, cancelable: true }));

			expect(form.querySelector('input[name="fallbackQuery"]')).toBeNull();
			expect(beforeSubmitCalls(fire)).toBe(0);
			expect(submitsOf(form)).toBe(0);

			controller.config.settings!.disableSubmit = false;
			const event = new Event('submit', { bubbles: true, cancelable: true });
			await dispatchAndSettle(form, event);

			expect(event.defaultPrevented).toBe(true);
			expect((form.querySelector('input[name="fallbackQuery"]') as HTMLInputElement).value).toBe('dress');
			expect(beforeSubmitCalls(fire)).toBe(1);
			expect(submitsOf(form)).toBe(1);
		});

		// an earlier submit cancelled by beforeSubmit, or a page restored from the back/forward cache, can leave one behind
		const addLeftoverFallbackQuery = (form: HTMLFormElement) => {
			const leftover = document.createElement('input');
			leftover.type = 'hidden';
			leftover.name = 'fallbackQuery';
			leftover.value = 'stale';
			form.append(leftover);
		};

		it('removes a leftover fallbackQuery input when the submitted query has no correction', async () => {
			const controller = createController(formConfig(), 'default');
			controller.urlManager = controller.urlManager.set('query', query);
			await controller.bind();
			await controller.search();
			expect(controller.store.search.correctedQuery).toBeUndefined();

			const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement;
			inputEl.value = query;
			const form = inputEl.form!;
			addLeftoverFallbackQuery(form);

			expect((form.querySelector('input[name="fallbackQuery"]') as HTMLInputElement).value).toBe('stale');

			await dispatchAndSettle(form, new Event('submit', { bubbles: true, cancelable: true }));

			expect(form.querySelector('input[name="fallbackQuery"]')).toBeNull();
			expect(submitsOf(form)).toBe(1);
		});

		it('replaces a leftover fallbackQuery input with the current correction', async () => {
			const controller = createController(formConfig());
			controller.urlManager = controller.urlManager.set('query', query);
			await controller.bind();
			await controller.search();

			const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement;
			inputEl.value = query;
			const form = inputEl.form!;
			addLeftoverFallbackQuery(form);

			expect((form.querySelector('input[name="fallbackQuery"]') as HTMLInputElement).value).toBe('stale');

			await dispatchAndSettle(form, new Event('submit', { bubbles: true, cancelable: true }));

			const fallbackInputs = form.querySelectorAll('input[name="fallbackQuery"]');
			expect(fallbackInputs).toHaveLength(1);
			expect((fallbackInputs[0] as HTMLInputElement).value).toBe('dress');
			expect(submitsOf(form)).toBe(1);
		});
	});

	describe('clearing the input', () => {
		const setup = async (settings: AutocompleteStoreConfig['settings']) => {
			// own settings - earlier tests mutate the settings object shared through acConfigBase
			const termsConfig = { ...acConfig, settings };
			// detached as createAutocompleteController does - reset (detach(true)) because earlier tests replace window.location
			const detachedServices = { urlManager: urlManager.detach(true) };
			const controller = new AutocompleteController(termsConfig, {
				client: new MockClient(globals, {}),
				store: new AutocompleteStore(termsConfig, detachedServices),
				urlManager: detachedServices.urlManager,
				eventManager: new EventManager(),
				profiler: new Profiler(),
				logger: new Logger(),
				tracker: new Tracker(globals),
			});

			(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'default', siteId: '8uyt2m' });
			await controller.bind();

			const inputEl = document.querySelector(controller.config.selector) as HTMLInputElement;
			const type = (value: string) => {
				inputEl.value = value;
				inputEl.dispatchEvent(new Event('input'));
			};

			return { controller, type };
		};

		afterEach(() => {
			window.localStorage.removeItem('athos-history');
		});

		it('searches again when previewing a trending term for the current query', async () => {
			const { controller, type } = await setup({ trending: { limit: 5, showResults: true } });
			await waitFor(() => {
				expect(controller.store.trending[0].value).toBe('dress');
			});

			type('dress');
			await waitFor(() => {
				expect(controller.urlManager.state.query).toBe('dress');
				expect(controller.store.loaded).toBe(true);
				expect(controller.store.loading).toBe(false);
			});
			const resultCount = controller.store.results.length;
			expect(resultCount).toBeGreaterThan(0);

			const autocompletefn = jest.spyOn(controller.client, 'autocomplete');

			// the store reset empties the results and the preview of 'dress' must search to restore them
			type('');
			await waitFor(() => {
				expect(controller.store.trending[0].active).toBe(true);
				expect(controller.store.loading).toBe(false);
				expect(controller.store.results.length).toBe(resultCount);
			});
			expect(controller.urlManager.state.query).toBe('dress');
			// the URL reset before the preview does not search on its own
			expect(autocompletefn).toHaveBeenCalledTimes(1);
		});

		it('searches again when previewing a history term for the current query', async () => {
			window.localStorage.setItem('athos-history', JSON.stringify({ history: JSON.stringify(['dress']) }));

			const { controller, type } = await setup({ history: { limit: 5, showResults: true } });
			expect(controller.store.history[0].value).toBe('dress');

			type('dress');
			await waitFor(() => {
				expect(controller.urlManager.state.query).toBe('dress');
				expect(controller.store.loaded).toBe(true);
				expect(controller.store.loading).toBe(false);
			});
			const resultCount = controller.store.results.length;
			expect(resultCount).toBeGreaterThan(0);

			const autocompletefn = jest.spyOn(controller.client, 'autocomplete');

			type('');
			await waitFor(() => {
				expect(controller.store.history[0].active).toBe(true);
				expect(controller.store.loading).toBe(false);
				expect(controller.store.results.length).toBe(resultCount);
			});
			expect(controller.urlManager.state.query).toBe('dress');
			expect(autocompletefn).toHaveBeenCalledTimes(1);
		});

		it('searches again when typing the query of the previewed term', async () => {
			const { controller, type } = await setup({ trending: { limit: 5, showResults: true } });
			await waitFor(() => {
				expect(controller.store.trending[0].value).toBe('dress');
			});

			type('dress');
			await waitFor(() => {
				expect(controller.store.loaded).toBe(true);
				expect(controller.store.loading).toBe(false);
			});
			const termValues = controller.store.terms.map((term) => term.value);
			expect(termValues.length).toBeGreaterThan(0);

			// the trending preview has no suggestion terms
			type('');
			await waitFor(() => {
				expect(controller.store.trending[0].active).toBe(true);
				expect(controller.store.loading).toBe(false);
				expect(controller.store.results.length).toBeGreaterThan(0);
			});
			expect(controller.store.terms).toEqual([]);

			const autocompletefn = jest.spyOn(controller.client, 'autocomplete');

			// typing the previewed query must search to bring the suggestion terms back
			type('dress');
			await waitFor(() => {
				expect(autocompletefn).toHaveBeenCalledTimes(1);
				expect(controller.store.loading).toBe(false);
				expect(controller.store.terms.map((term) => term.value)).toEqual(termValues);
			});
			expect(controller.urlManager.state.query).toBe('dress');
		});
	});
});

describe('Autocomplete Controller quickview', () => {
	let originalAthos: any;

	beforeEach(() => {
		document.body.innerHTML = '<div><input type="text" id="search_query"></div>';
		acConfig = Object.assign({}, acConfigBase); // reset config
		acConfig.id = uuidv4().split('-').join('');

		urlManager = new UrlManager(new QueryStringTranslator({ queryParameter: 'search_query' }), reactLinker);
		services = { urlManager };
	});

	it('quickview forwards the result and itself to the quickview manager', async () => {
		const show = jest.fn();
		const controller = new AutocompleteController(acConfig, {
			client: new MockClient(globals, {}),
			store: new AutocompleteStore(acConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
			quickviewManager: { show } as any,
		});

		const result: any = { id: 'ac-child-1', mappings: { core: { parentId: 'ac-parent-1' } } };
		await controller.quickview(result);

		expect(show).toHaveBeenCalledWith(result, expect.objectContaining({ controller }));

		const fallbackResult: any = { id: 'ac-1' };
		await controller.quickview(fallbackResult);

		expect(show).toHaveBeenCalledWith(fallbackResult, expect.objectContaining({ controller }));
	});
});
