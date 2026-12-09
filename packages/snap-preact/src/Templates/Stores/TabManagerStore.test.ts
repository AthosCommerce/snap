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

	// every autocomplete tab controller binds to the same input - only the active tab may handle a submit
	describe('submit', () => {
		const acTabs: AutocompleteTabConfig[] = [
			{ id: 'ACProducts', siteId: 'abc123', param: 'prod', default: true },
			{ id: 'ACBlog', siteId: 'xyz789', param: 'blog' },
		];
		const query = 'dresss';
		const selector = '#ac-input';

		// mock responses: 'default' carries no corrected query, 'corrected' corrects the query to 'dress'
		const createTabController = (tab: AutocompleteTabConfig, mockResponse: 'default' | 'corrected', action: string) => {
			const config = { id: tab.id, selector, action, globals: {}, settings: {} };
			const translator = new UrlTranslator({ parameters: { custom: { [TAB_PARAM]: { type: 'query' } } } });
			// every url a tab builds carries its own tab param, as SnapTemplates configures them
			const urlManager = new UrlManager(translator, reactLinker, { [TAB_PARAM]: tab.param }, undefined, undefined, [], { url: '' }).set(
				'query',
				query
			);

			const controller = new AutocompleteController(config, {
				client: new MockClient(globals, {}),
				store: new AutocompleteStore(config, { urlManager }),
				urlManager,
				eventManager: new EventManager(),
				profiler: new Profiler(),
				logger: new Logger(),
				tracker: new Tracker(globals),
			});
			(controller.client as MockClient).mockData.updateConfig({ autocomplete: mockResponse, siteId: '8uyt2m' });

			return controller;
		};

		// ACProducts has no correction for the query, ACBlog corrects it - the SE-400 reproduction
		const setupTabs = async ({ action = '' } = {}) => {
			document.body.innerHTML = action ? `<input type="text" id="ac-input">` : `<form action="/search"><input type="text" id="ac-input"></form>`;

			const controllers = [createTabController(acTabs[0], 'default', action), createTabController(acTabs[1], 'corrected', action)];
			for (const controller of controllers) {
				await controller.bind();
				await controller.search();
			}

			const input = document.querySelector(selector) as HTMLInputElement;
			input.value = query;
			const fires = controllers.map((controller) => jest.spyOn(controller.eventManager, 'fire'));

			return { controllers, input, form: input.form, fires };
		};

		// waitFor cannot assert the negative cases, so elapse the submit delay on the fake clock instead
		const dispatchAndSettle = async (target: EventTarget, event: Event) => {
			jest.useFakeTimers({ doNotFake: ['performance'] });
			try {
				target.dispatchEvent(event);
				await jest.advanceTimersByTimeAsync(INPUT_DELAY + 10);
			} finally {
				jest.runOnlyPendingTimers();
				jest.useRealTimers();
			}
		};

		const submitForm = (form: HTMLFormElement) => dispatchAndSettle(form, new Event('submit', { bubbles: true, cancelable: true }));

		const beforeSubmitCalls = (fire: jest.SpyInstance) => fire.mock.calls.filter(([event]) => event == 'beforeSubmit').length;

		const hiddenValue = (form: HTMLFormElement, name: string) =>
			(form.querySelector(`input[type="hidden"][name="${name}"]`) as HTMLInputElement | null)?.value;

		let formSubmitSpy: jest.SpyInstance;
		// count only this form's submits - earlier tests can still have a pending submit on their own (detached) form
		const submitsOf = (form: HTMLFormElement) => formSubmitSpy.mock.contexts.filter((context) => context === form).length;

		beforeEach(() => {
			formSubmitSpy = jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined);
		});

		afterEach(() => {
			formSubmitSpy.mockRestore();
			document.body.innerHTML = '';
		});

		it('submits only from the active tab, so an inactive tab correction never reaches the form', async () => {
			const { controllers, form, fires } = await setupTabs();

			expect(controllers[0].store.search.correctedQuery).toBeUndefined();
			expect(controllers[1].store.search.correctedQuery?.string).toBe('dress');

			new TabManagerStore(acTabs, controllers);
			await submitForm(form!);

			expect(hiddenValue(form!, 'fallbackQuery')).toBeUndefined();
			expect(hiddenValue(form!, TAB_PARAM)).toBe('prod');
			expect(beforeSubmitCalls(fires[0])).toBe(1);
			expect(beforeSubmitCalls(fires[1])).toBe(0);
			expect(submitsOf(form!)).toBe(1);
		});

		it('submits the active tab correction as fallbackQuery when the active tab has one', async () => {
			const { controllers, form, fires } = await setupTabs();
			const blogDefault = [
				{ ...acTabs[0], default: false },
				{ ...acTabs[1], default: true },
			];

			new TabManagerStore(blogDefault, controllers);
			await submitForm(form!);

			expect(hiddenValue(form!, 'fallbackQuery')).toBe('dress');
			expect(hiddenValue(form!, TAB_PARAM)).toBe('blog');
			expect(beforeSubmitCalls(fires[0])).toBe(0);
			expect(beforeSubmitCalls(fires[1])).toBe(1);
			expect(submitsOf(form!)).toBe(1);
		});

		it('enables submit on the active autocomplete tab and disables it everywhere else', () => {
			const controllers = setupAutocomplete(acTabs);

			expect(controllers[0].config.settings?.disableSubmit).toBeUndefined();
			expect(controllers[1].config.settings?.disableSubmit).toBeUndefined();

			new TabManagerStore(acTabs, controllers);

			expect(controllers[0].config.settings?.disableSubmit).toBe(false);
			expect(controllers[1].config.settings?.disableSubmit).toBe(true);
		});

		it('moves submit along with the active tab', () => {
			const controllers = setupAutocomplete(acTabs);
			const tabManager = new TabManagerStore(acTabs, controllers);

			expect(controllers[0].config.settings?.disableSubmit).toBe(false);
			expect(controllers[1].config.settings?.disableSubmit).toBe(true);

			tabManager.setActive('ACBlog');

			expect(controllers[0].config.settings?.disableSubmit).toBe(true);
			expect(controllers[1].config.settings?.disableSubmit).toBe(false);
		});

		it('uses the newly active tab correction after switching tabs, and none after switching back', async () => {
			const { controllers, form, fires } = await setupTabs();
			const tabManager = new TabManagerStore(acTabs, controllers);

			tabManager.setActive('ACBlog');
			await submitForm(form!);

			expect(hiddenValue(form!, 'fallbackQuery')).toBe('dress');
			expect(hiddenValue(form!, TAB_PARAM)).toBe('blog');
			expect(beforeSubmitCalls(fires[0])).toBe(0);
			expect(beforeSubmitCalls(fires[1])).toBe(1);

			tabManager.setActive('ACProducts');
			await submitForm(form!);

			expect(hiddenValue(form!, 'fallbackQuery')).toBeUndefined();
			expect(hiddenValue(form!, TAB_PARAM)).toBe('prod');
			expect(beforeSubmitCalls(fires[0])).toBe(1);
			expect(beforeSubmitCalls(fires[1])).toBe(1);
			expect(submitsOf(form!)).toBe(2);
		});

		describe('with an action configured (enter key)', () => {
			const action = '/search';
			let hrefs: string[];
			let originalLocation: Location;

			beforeEach(() => {
				hrefs = [];
				originalLocation = window.location;
				// @ts-ignore - jsdom does not support navigation, so window.location is replaced to record it
				delete window.location;
				window.location = {
					get href() {
						return hrefs[hrefs.length - 1] || '';
					},
					set href(value: string) {
						hrefs.push(value);
					},
				} as unknown as string & Location;
			});

			afterEach(() => {
				window.location = originalLocation as unknown as string & Location;
			});

			const pressEnter = (input: HTMLInputElement) =>
				dispatchAndSettle(input, new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode: 13 }));

			const navigatedTo = (href: string) => {
				const url = new URL(href, 'https://localhost');
				return { path: url.pathname, params: Object.fromEntries(url.searchParams) };
			};

			it('navigates once, from the active tab, without an inactive tab correction', async () => {
				const { controllers, input, fires } = await setupTabs({ action });
				new TabManagerStore(acTabs, controllers);

				await pressEnter(input);

				expect(hrefs).toHaveLength(1);
				expect(navigatedTo(hrefs[0])).toEqual({ path: action, params: { q: query, [TAB_PARAM]: 'prod' } });
				expect(beforeSubmitCalls(fires[0])).toBe(1);
				expect(beforeSubmitCalls(fires[1])).toBe(0);
			});

			it('navigates with the newly active tab param and correction after switching tabs', async () => {
				const { controllers, input, fires } = await setupTabs({ action });
				const tabManager = new TabManagerStore(acTabs, controllers);

				tabManager.setActive('ACBlog');
				await pressEnter(input);

				expect(hrefs).toHaveLength(1);
				expect(navigatedTo(hrefs[0])).toEqual({ path: action, params: { q: query, [TAB_PARAM]: 'blog', fallbackQuery: 'dress' } });
				expect(beforeSubmitCalls(fires[0])).toBe(0);
				expect(beforeSubmitCalls(fires[1])).toBe(1);
			});
		});

		it('leaves search tab controllers untouched', () => {
			const { controllers } = setup(tabs);

			new TabManagerStore(tabs, controllers);

			controllers.forEach((controller) => expect('disableSubmit' in (controller.config.settings || {})).toBe(false));
		});
	});
});
