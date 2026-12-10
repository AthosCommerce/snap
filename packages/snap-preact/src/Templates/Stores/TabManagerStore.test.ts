import 'whatwg-fetch';

import { SearchStore, AutocompleteStore } from '@athoscommerce/snap-store-mobx';
import { SearchController, AutocompleteController, INPUT_DELAY } from '@athoscommerce/snap-controller';
import type { AutocompleteTabConfig, SearchTabConfig } from '@athoscommerce/snap-controller';
import { UrlManager, UrlTranslator, reactLinker } from '@athoscommerce/snap-url-manager';
import { EventManager } from '@athoscommerce/snap-event-manager';
import { Profiler } from '@athoscommerce/snap-profiler';
import { Logger } from '@athoscommerce/snap-logger';
import { Tracker } from '@athoscommerce/snap-tracker';
import { MockClient } from '@athoscommerce/snap-shared';

import { TabManagerStore, TAB_ID_DEFAULT_PARAM } from './TabManagerStore';

const globals = { siteId: 'ga9kq2' };
const TAB_PARAM = TAB_ID_DEFAULT_PARAM;

// mocks fetch so the beacon client does not make network requests
jest.spyOn(global.window, 'fetch').mockImplementation(() => Promise.resolve({ status: 200, json: () => Promise.resolve({}) } as Response));

// detached url managers keep `go()` out of jsdom navigation and let a starting url be seeded
const createUrlManager = (url = '', tabParam = TAB_PARAM) => {
	const translator = new UrlTranslator({ parameters: { custom: { [tabParam]: { type: 'query' } } } });
	return new UrlManager(translator, reactLinker, undefined, undefined, undefined, [], { url });
};

// attached to the jsdom url so that popstate reaches the url manager subscriptions
const createLiveUrlManager = (tabParam = TAB_PARAM) => {
	const translator = new UrlTranslator({ parameters: { custom: { [tabParam]: { type: 'query' } } } });
	return new UrlManager(translator, reactLinker);
};

const createController = (id: string, urlManager: UrlManager) => {
	const config = { id, globals: {}, settings: {} };

	return new SearchController(config, {
		client: new MockClient(globals, {}),
		store: new SearchStore(config, { urlManager }),
		urlManager,
		eventManager: new EventManager(),
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	});
};

const setup = (tabs: SearchTabConfig[], startingUrl = '') => {
	const controllers = tabs.map((tab) => createController(tab.id, createUrlManager(startingUrl)));
	const searchSpies = controllers.map((controller) => jest.spyOn(controller, 'search').mockResolvedValue(undefined as any));

	return { controllers, searchSpies };
};

const createAutocompleteController = (id: string, urlManager: UrlManager) => {
	const config = { id, selector: `#${id}`, action: '', globals: {}, settings: {} };

	return new AutocompleteController(config, {
		client: new MockClient(globals, {}),
		store: new AutocompleteStore(config, { urlManager }),
		urlManager,
		eventManager: new EventManager(),
		profiler: new Profiler(),
		logger: new Logger(),
		tracker: new Tracker(globals),
	});
};

const setupAutocomplete = (tabs: AutocompleteTabConfig[]) => tabs.map((tab) => createAutocompleteController(tab.id, createUrlManager()));

describe('TabManagerStore', () => {
	const tabs: SearchTabConfig[] = [
		{ id: 'Products', siteId: 'abc123', param: 'prod' },
		{ id: 'Blog', siteId: 'xyz789', param: 'blog' },
	];

	describe('tab construction', () => {
		it('builds a tab for each config', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.tabs).toHaveLength(2);
			expect(tabManager.tabs.map((tab) => tab.id)).toEqual(['Products', 'Blog']);
			expect(tabManager.tabs[0].siteId).toBe('abc123');
		});

		it('uses the configured param as the tab param value', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.param).toBe(TAB_ID_DEFAULT_PARAM);
			expect(tabManager.tabs.map((tab) => tab.param)).toEqual(['prod', 'blog']);
		});

		it('carries the label through from config', () => {
			const labelled: SearchTabConfig[] = [
				{ id: 'Products', siteId: 'abc123', param: 'prod', label: 'Shop' },
				{ id: 'Blog', siteId: 'xyz789', param: 'blog' },
			];
			const { controllers } = setup(labelled);
			const tabManager = new TabManagerStore(labelled, controllers);

			expect(tabManager.tabs[0].label).toBe('Shop');
			expect(tabManager.tabs[1].label).toBeUndefined();
		});

		it('skips a tab config with no matching controller', () => {
			const { controllers } = setup(tabs);
			const withExtra: SearchTabConfig[] = [...tabs, { id: 'Missing', siteId: 'nomatch', param: 'missing' }];
			const tabManager = new TabManagerStore(withExtra, controllers);

			expect(tabManager.tabs).toHaveLength(2);
			expect(tabManager.getTab('Missing')).toBeUndefined();
		});
	});

	describe('active tab resolution', () => {
		it('activates the first tab by default', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.active?.id).toBe('Products');
		});

		it('activates the tab flagged as default', () => {
			const withDefault: SearchTabConfig[] = [
				{ id: 'Products', siteId: 'abc123', param: 'prod' },
				{ id: 'Blog', siteId: 'xyz789', param: 'blog', default: true },
			];
			const { controllers } = setup(withDefault);
			const tabManager = new TabManagerStore(withDefault, controllers);

			expect(tabManager.active?.id).toBe('Blog');
		});

		it('activates the tab matching the url param value', () => {
			const { controllers } = setup(tabs, '?tab=blog');
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.active?.id).toBe('Blog');
		});

		it('falls back to the default tab when the url value matches no tab', () => {
			const { controllers } = setup(tabs, '?tab=nothing');
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.active?.id).toBe('Products');
		});
	});

	describe('setActive', () => {
		it('changes the active tab', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Blog');

			expect(tabManager.active?.id).toBe('Blog');
		});

		it('writes the tab param value to the url', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Blog');

			// the newly active tab's own url manager holds the state
			expect(controllers[1].urlManager.detached?.url).toContain(`${TAB_PARAM}=blog`);
		});

		it('ignores an unknown tab id', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Nope');

			expect(tabManager.active?.id).toBe('Products');
		});

		it('is a no-op when the tab is already active', () => {
			const { controllers, searchSpies } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			searchSpies.forEach((spy) => spy.mockClear());
			tabManager.setActive('Products');

			expect(controllers[0].urlManager.detached?.url).toBe('');
			expect(searchSpies[0]).not.toHaveBeenCalled();
		});
	});

	describe('back/forward navigation', () => {
		beforeEach(() => {
			window.history.replaceState(null, '', '/');
		});

		it('activates the tab from the url without pushing another history entry', () => {
			const controllers = tabs.map((tab) => createController(tab.id, createLiveUrlManager()));
			controllers.forEach((controller) => jest.spyOn(controller, 'search').mockResolvedValue(undefined as any));
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Blog');
			expect(window.location.search).toBe(`?${TAB_PARAM}=blog`);

			const pushState = jest.spyOn(window.history, 'pushState');

			// browser back to the entry without a tab param
			window.history.replaceState(null, '', '/');
			window.dispatchEvent(new PopStateEvent('popstate'));

			expect(tabManager.active?.id).toBe('Products');
			expect(pushState).not.toHaveBeenCalled();
			expect(window.location.search).toBe('');

			pushState.mockRestore();
		});
	});

	describe('prefetch', () => {
		it('searches every tab by default', () => {
			const { controllers, searchSpies } = setup(tabs);
			new TabManagerStore(tabs, controllers);

			expect(searchSpies[0]).toHaveBeenCalled();
			expect(searchSpies[1]).toHaveBeenCalled();
		});

		it('does not search a tab that opts out of prefetching', () => {
			const noPrefetch: SearchTabConfig[] = [
				{ id: 'Products', siteId: 'abc123', param: 'prod' },
				{ id: 'Blog', siteId: 'xyz789', param: 'blog', prefetch: false },
			];
			const { controllers, searchSpies } = setup(noPrefetch);
			new TabManagerStore(noPrefetch, controllers);

			expect(searchSpies[0]).toHaveBeenCalled();
			expect(searchSpies[1]).not.toHaveBeenCalled();
		});

		it('always searches the active tab even when it opts out of prefetching', () => {
			const noPrefetch: SearchTabConfig[] = [
				{ id: 'Products', siteId: 'abc123', param: 'prod', prefetch: false },
				{ id: 'Blog', siteId: 'xyz789', param: 'blog', prefetch: false, default: true },
			];
			const { controllers, searchSpies } = setup(noPrefetch);
			new TabManagerStore(noPrefetch, controllers);

			expect(searchSpies[0]).not.toHaveBeenCalled();
			expect(searchSpies[1]).toHaveBeenCalled();
		});

		it('searches a deferred tab when it becomes active', () => {
			const noPrefetch: SearchTabConfig[] = [
				{ id: 'Products', siteId: 'abc123', param: 'prod' },
				{ id: 'Blog', siteId: 'xyz789', param: 'blog', prefetch: false },
			];
			const { controllers, searchSpies } = setup(noPrefetch);
			const tabManager = new TabManagerStore(noPrefetch, controllers);

			expect(searchSpies[1]).not.toHaveBeenCalled();

			tabManager.setActive('Blog');

			expect(searchSpies[1]).toHaveBeenCalled();
		});
	});

	describe('lookups', () => {
		it('finds a tab by id and by param', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.getTab('Blog')?.id).toBe('Blog');
			expect(tabManager.getTabByParam('blog')?.id).toBe('Blog');
			expect(tabManager.getTab('blog')).toBeUndefined();
			expect(tabManager.getTabByParam('Blog')).toBeUndefined();
		});
	});

	describe('redirects', () => {
		it('leaves redirects enabled on the active tab and disables them everywhere else', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			expect(tabManager.active?.id).toBe('Products');
			expect(controllers[0].config.settings?.redirects).toEqual({ merchandising: true, singleResult: true });
			expect(controllers[1].config.settings?.redirects).toEqual({ merchandising: false, singleResult: false });
		});

		it('moves the enabled redirects along with the active tab', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Blog');

			expect(controllers[0].config.settings?.redirects).toEqual({ merchandising: false, singleResult: false });
			expect(controllers[1].config.settings?.redirects).toEqual({ merchandising: true, singleResult: true });
		});

		it('restores the tab specific configured values rather than a blanket enable', () => {
			const { controllers } = setup(tabs);
			controllers[1].config.settings!.redirects = { merchandising: true, singleResult: false };
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Blog');

			expect(controllers[1].config.settings?.redirects).toEqual({ merchandising: true, singleResult: false });
		});

		it('disables redirects on inactive autocomplete tabs', () => {
			const acTabs: AutocompleteTabConfig[] = [
				{ id: 'ACProducts', siteId: 'abc123', param: 'prod' },
				{ id: 'ACBlog', siteId: 'xyz789', param: 'blog' },
			];
			const controllers = setupAutocomplete(acTabs);
			controllers.forEach((controller) => (controller.config.settings!.redirects = { merchandising: true, singleResult: true }));

			const tabManager = new TabManagerStore(acTabs, controllers);

			expect(controllers[0].config.settings?.redirects).toEqual({ merchandising: true, singleResult: true });
			expect(controllers[1].config.settings?.redirects).toEqual({ merchandising: false, singleResult: false });

			tabManager.setActive('ACBlog');

			expect(controllers[0].config.settings?.redirects).toEqual({ merchandising: false, singleResult: false });
			expect(controllers[1].config.settings?.redirects).toEqual({ merchandising: true, singleResult: true });
		});
	});

	describe('submit', () => {
		const acTabs: AutocompleteTabConfig[] = [
			{ id: 'ACProducts', siteId: 'abc123', param: 'prod' },
			{ id: 'ACBlog', siteId: 'xyz789', param: 'blog' },
		];

		it('leaves submit enabled on the active autocomplete tab and disables it everywhere else', () => {
			const controllers = setupAutocomplete(acTabs);

			expect(controllers.map((controller) => controller.config.settings?.disableSubmit)).toEqual([undefined, undefined]);

			const tabManager = new TabManagerStore(acTabs, controllers);

			expect(tabManager.active?.id).toBe('ACProducts');
			expect(controllers.map((controller) => controller.config.settings?.disableSubmit)).toEqual([false, true]);
		});

		it('moves the enabled submit along with the active tab', () => {
			const controllers = setupAutocomplete(acTabs);
			const tabManager = new TabManagerStore(acTabs, controllers);

			tabManager.setActive('ACBlog');

			expect(controllers.map((controller) => controller.config.settings?.disableSubmit)).toEqual([true, false]);

			tabManager.setActive('ACProducts');

			expect(controllers.map((controller) => controller.config.settings?.disableSubmit)).toEqual([false, true]);
		});

		it('does not write submit settings on search tabs', () => {
			const { controllers } = setup(tabs);
			const tabManager = new TabManagerStore(tabs, controllers);

			tabManager.setActive('Blog');

			controllers.forEach((controller) => expect(controller.config.settings).not.toHaveProperty('disableSubmit'));
		});
	});

	describe('autocomplete tabs', () => {
		const acTabs: AutocompleteTabConfig[] = [
			{ id: 'ACProducts', siteId: 'abc123', param: 'prod' },
			{ id: 'ACBlog', siteId: 'xyz789', param: 'blog' },
		];

		const createForm = () => {
			const form = document.createElement('form');
			const input = document.createElement('input');
			input.name = 'q';
			form.append(input);
			document.body.append(form);

			return { form, input };
		};

		afterEach(() => {
			document.body.innerHTML = '';
		});

		it('adds a hidden input carrying the active tab on submit', async () => {
			const controllers = setupAutocomplete(acTabs);
			new TabManagerStore(acTabs, controllers);
			const { form, input } = createForm();

			await controllers[0].eventManager.fire('beforeSubmit', { controller: controllers[0], input });

			const hidden = form.querySelector('input[type="hidden"]') as HTMLInputElement;

			expect(hidden).toBeTruthy();
			expect(hidden.name).toBe(TAB_PARAM);
			expect(hidden.value).toBe('prod');
		});

		it('updates the existing hidden input rather than appending another', async () => {
			const controllers = setupAutocomplete(acTabs);
			const tabManager = new TabManagerStore(acTabs, controllers);
			const { form, input } = createForm();

			await controllers[0].eventManager.fire('beforeSubmit', { controller: controllers[0], input });

			tabManager.setActive('ACBlog');

			await controllers[0].eventManager.fire('beforeSubmit', { controller: controllers[0], input });

			const hidden = form.querySelectorAll('input[type="hidden"]');

			expect(hidden).toHaveLength(1);
			expect((hidden[0] as HTMLInputElement).value).toBe('blog');
		});

		it('does nothing when the input has no form', async () => {
			const controllers = setupAutocomplete(acTabs);
			new TabManagerStore(acTabs, controllers);
			const input = document.createElement('input');

			await controllers[0].eventManager.fire('beforeSubmit', { controller: controllers[0], input });

			expect(document.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
		});
	});

	// SE-400: every autocomplete tab binds to the same input, so a spelling correction from a tab the
	// shopper is not viewing must not reach the search url
	describe('submitting autocomplete tabs', () => {
		const acTabs: AutocompleteTabConfig[] = [
			{ id: 'ACProducts', siteId: 'abc123', param: 'prod', default: true },
			{ id: 'ACBlog', siteId: 'xyz789', param: 'blog' },
		];
		const query = 'dresss';

		// enough fake time for every submit handler to finish waiting out INPUT_DELAY
		const SUBMIT_DELAY = INPUT_DELAY * 5;

		// Products answers without a correction, Blog corrects the query to 'dress'
		const fixtures: Record<string, string> = { ACProducts: 'ac.query.dress', ACBlog: 'corrected' };

		const setupBoundTabs = async (action: string) => {
			document.body.innerHTML = '<form action="/search.html"><input type="text" id="ac-input" name="q"></form>';

			const controllers = acTabs.map((tab) => {
				const urlManager = createUrlManager();
				const config = { id: tab.id, selector: '#ac-input', action, globals: {}, settings: {} };
				const client = new MockClient(globals, {});
				client.mockData.updateConfig({ siteId: '8uyt2m', autocomplete: fixtures[tab.id] });

				return new AutocompleteController(config, {
					client,
					store: new AutocompleteStore(config, { urlManager }),
					urlManager,
					eventManager: new EventManager(),
					profiler: new Profiler(),
					logger: new Logger(),
					tracker: new Tracker(globals),
				});
			});

			for (const controller of controllers) {
				await controller.bind();
				controller.urlManager = controller.urlManager.reset().set('query', query);
				await controller.search();
			}

			const tabManager = new TabManagerStore(acTabs, controllers);
			const input = document.querySelector('#ac-input') as HTMLInputElement;
			input.value = query;

			return { controllers, tabManager, input, form: input.form! };
		};

		// runs the submit handlers to completion on a fake clock
		const submit = async (trigger: () => void) => {
			jest.useFakeTimers({ doNotFake: ['performance'] });
			try {
				trigger();
				await jest.advanceTimersByTimeAsync(SUBMIT_DELAY);
			} finally {
				jest.runOnlyPendingTimers();
				jest.useRealTimers();
			}
		};

		const pressEnter = (input: HTMLInputElement) => input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: 13 }));

		let formSubmitSpy: jest.SpyInstance;
		let navigations: string[];
		const originalLocation = window.location;

		beforeEach(() => {
			// jsdom implements neither form submission nor navigation - record both instead
			formSubmitSpy = jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined);
			navigations = [];
			Object.defineProperty(window, 'location', {
				configurable: true,
				value: {
					get href() {
						return navigations[navigations.length - 1] ?? originalLocation.href;
					},
					set href(value: string) {
						navigations.push(value);
					},
				},
			});
		});

		afterEach(() => {
			formSubmitSpy.mockRestore();
			Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
			document.body.innerHTML = '';
		});

		it('only submits the form once, without the correction from the inactive tab', async () => {
			const { controllers, tabManager, form } = await setupBoundTabs('');

			// before: Products is active with no correction, while the inactive Blog tab has one
			expect(tabManager.active?.id).toBe('ACProducts');
			expect(controllers[0].store.search.correctedQuery).toBeUndefined();
			expect(controllers[1].store.search.correctedQuery?.string).toBe('dress');

			await submit(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

			expect(formSubmitSpy).toHaveBeenCalledTimes(1);
			expect(form.querySelectorAll('input[name="fallbackQuery"]')).toHaveLength(0);
		});

		it('only navigates once on Enter with an action, without the correction from the inactive tab', async () => {
			const { controllers, tabManager, input } = await setupBoundTabs('/search');

			expect(tabManager.active?.id).toBe('ACProducts');
			expect(controllers[0].store.search.correctedQuery).toBeUndefined();
			expect(controllers[1].store.search.correctedQuery?.string).toBe('dress');

			await submit(() => pressEnter(input));

			expect(navigations).toHaveLength(1);
			expect(navigations[0]).not.toContain('fallbackQuery');
		});

		it('submits the correction of the tab that became active', async () => {
			const { tabManager, input } = await setupBoundTabs('/search');

			tabManager.setActive('ACBlog');

			await submit(() => pressEnter(input));

			expect(navigations).toHaveLength(1);
			expect(navigations[0]).toContain('fallbackQuery=dress');
		});

		it('does not carry a correction over when switching back to a tab without one', async () => {
			const { tabManager, form } = await setupBoundTabs('');
			const hiddenInputs = () =>
				Array.from(form.querySelectorAll('input[type="hidden"]')).map((input) => [
					(input as HTMLInputElement).name,
					(input as HTMLInputElement).value,
				]);

			tabManager.setActive('ACBlog');
			await submit(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

			expect(formSubmitSpy).toHaveBeenCalledTimes(1);
			expect(hiddenInputs()).toEqual([
				['fallbackQuery', 'dress'],
				[TAB_PARAM, 'blog'],
			]);

			tabManager.setActive('ACProducts');
			await submit(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

			expect(formSubmitSpy).toHaveBeenCalledTimes(2);
			expect(hiddenInputs()).toEqual([[TAB_PARAM, 'prod']]);
		});
	});
});
