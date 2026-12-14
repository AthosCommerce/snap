import 'whatwg-fetch';

import { cleanup, waitFor } from '@testing-library/preact';

import { MockClient } from '@athoscommerce/snap-shared';
import { Tracker, TrackerGlobals } from '@athoscommerce/snap-tracker';
import { Logger } from '@athoscommerce/snap-logger';
import { cookies, version } from '@athoscommerce/snap-toolbox';

import type { SearchControllerConfig, AutocompleteControllerConfig } from '@athoscommerce/snap-controller';

import { Snap, SnapConfig, DEV_COOKIE } from './Snap';
import type { AutocompleteStore } from '@athoscommerce/snap-store-mobx';
import { ClientGlobals } from '@athoscommerce/snap-client';

const generateBaseConfig = (): SnapConfig => {
	return {
		client: {
			globals: {
				siteId: '8uyt2m',
			},
		},
	};
};

const Component = (props: any) => {
	const controller = props.controller;
	return <div className="injectedComponent">{controller.type}</div>;
};

const wait = (time = 1) => {
	return new Promise((resolve) => {
		setTimeout(resolve, time);
	});
};

const resetAllCookies = () => {
	const cookies = document.cookie.split(';');
	for (let i = 0; i < cookies.length; i++) {
		const cookie = cookies[i];
		const eqPos = cookie.indexOf('=');
		const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
		document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT';
	}
};

// attribute click tracking tests before snap-preact tests as it deletes window.athos
describe('Attribute Click Tracking', () => {
	afterEach(() => {
		global.document.body.innerHTML = '';
	});

	afterAll(() => {
		resetAllCookies();
	});

	it('can track ss-track-cart-add', async () => {
		const attribute = 'ss-track-cart-add';
		const skus = ['abc123'];

		global.document.body.innerHTML = `<div>
			<button ${attribute}='${skus.join(',')}'></button>
		</div>`;

		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);
		const trackEvent = jest.spyOn(snap.tracker.cookies.cart, 'add');

		const clickEvent = new Event('click', {
			bubbles: true, // required because our click event is attached to the document
		});

		const button = global.document.querySelector(`[${attribute}]`);
		button?.dispatchEvent(clickEvent);

		expect(trackEvent).toHaveBeenCalledWith(skus);
		expect(global.document.cookie).toContain(`ssCartProducts=${encodeURIComponent(skus.join(','))}`);

		trackEvent.mockRestore();
	});

	it('can track ss-track-cart-remove', async () => {
		const attribute = 'ss-track-cart-remove';
		const skus = ['abc123'];

		global.document.body.innerHTML = `<div>
			<button ${attribute}='${skus.join(',')}'></button>
		</div>`;

		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);
		const trackEvent = jest.spyOn(snap.tracker.cookies.cart, 'remove');

		const clickEvent = new Event('click', {
			bubbles: true, // required because our click event is attached to the document
		});

		const button = global.document.querySelector(`[${attribute}]`);
		button?.dispatchEvent(clickEvent);

		expect(trackEvent).toHaveBeenCalledWith(skus);
		expect(global.document.cookie).not.toContain(`${skus[0]}`);

		trackEvent.mockRestore();
	});

	it('can track ss-track-cart-clear', async () => {
		const attribute = 'ss-track-cart-clear';

		global.document.body.innerHTML = `<div>
			<button ${attribute}></button>
		</div>`;

		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);
		const trackEvent = jest.spyOn(snap.tracker.cookies.cart, 'clear');

		// first add products to cart
		const skus = ['abc123', 'def456'];
		snap.tracker.cookies.cart.add(skus);
		expect(global.document.cookie).toContain(`ssCartProducts=${encodeURIComponent(skus.join(','))}`);

		const clickEvent = new Event('click', {
			bubbles: true, // required because our click event is attached to the document
		});

		const button = global.document.querySelector(`[${attribute}]`);
		button?.dispatchEvent(clickEvent);

		expect(trackEvent).toHaveBeenCalledTimes(1);
		expect(global.document.cookie).not.toContain(`${skus[0]}`);
		expect(global.document.cookie).not.toContain(`${skus[1]}`);

		trackEvent.mockRestore();
	});

	it('can track ss-track-intellisuggest and ss-track-intellisuggest-signature', async () => {
		const intellisuggestData = 'intellisuggestData';
		const intellisuggestSignature = 'intellisuggestSignature';
		const href = '/search';

		global.document.body.innerHTML = `<div>
			<a 
				href='${href}' 
				ss-track-intellisuggest='${intellisuggestData}' 
				ss-track-intellisuggest-signature='${intellisuggestSignature}'>
			</a>
		</div>`;

		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);
		const trackEvent = jest.spyOn(snap.tracker.track.product, 'click');

		const clickEvent = new Event('click', {
			bubbles: true, // required because our click event is attached to the document
		});

		const button = global.document.querySelector('[ss-track-intellisuggest][ss-track-intellisuggest-signature]');
		button?.dispatchEvent(clickEvent);

		expect(trackEvent).toHaveBeenCalled();

		trackEvent.mockRestore();
	});

	it('can track if nested element is clicked', async () => {
		const attribute = 'ss-track-cart-add';
		const skus = ['abc123'];

		global.document.body.innerHTML = `<div>
			<button ${attribute}='${skus.join(',')}'>
				<span class='click'>Click Me</span>
			</button>
		</div>`;

		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);
		const trackEvent = jest.spyOn(snap.tracker.cookies.cart, 'add');

		const clickEvent = new Event('click', {
			bubbles: true, // required because our click event is attached to the document
		});

		const span = global.document.querySelector('span.click');
		span?.dispatchEvent(clickEvent);

		expect(trackEvent).toHaveBeenCalledWith(skus);
		expect(global.document.cookie).toContain(`ssCartProducts=${encodeURIComponent(skus.join(','))}`);

		trackEvent.mockRestore();
	});
});

describe('Snap Preact', () => {
	beforeEach(() => {
		delete window.athos;

		document.body.innerHTML = `<script id="athos-context"></script><div id="athos-content" style="min-height: 100vh"></div>`;
	});

	afterEach(cleanup);

	it('throws if configuration is not provided', () => {
		expect(() => {
			// @ts-ignore - testing bad instantiation
			new Snap();
		}).toThrow();
	});

	it('throws if configuration is not complete', () => {
		const config = {
			client: {},
		};

		expect(() => {
			// @ts-ignore - testing bad instantiation
			new Snap(config);
		}).toThrow();
	});

	it('uses the logger to log an error when no context is found', () => {
		const baseConfig = generateBaseConfig();
		document.body.innerHTML = '';

		const logger = new Logger({ prefix: 'Snap Preact ' });
		const spy = jest.spyOn(console, 'error');
		new Snap(baseConfig, { logger });
		expect(spy).toHaveBeenCalledWith('Snap failed to find global context');

		spy.mockClear();
	});

	it('creates a proper Snap object with minimal configuration', () => {
		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);

		// services are defined
		expect(snap.logger).toBeDefined();
		expect(snap.client).toBeDefined();
		expect(snap.tracker).toBeDefined();

		// snap passes the app mode down to the client config
		const extendedBaseConfig = { ...baseConfig };
		extendedBaseConfig.client!.config = {
			initiator: `athos/snap/preact/${version}`,
			mode: 'production',
		};

		// properties are defined
		// @ts-ignore - accessing private property
		expect(snap.config).toStrictEqual(extendedBaseConfig);
		expect(snap.context).toStrictEqual({});
		expect(snap.controllers).toStrictEqual({});
		// @ts-ignore - accessing private property
		expect(snap.mode).toBe('production');
		// @ts-ignore - accessing private property
		expect(snap.logger.mode).toBe('production');
		// @ts-ignore - accessing private property
		expect(snap.client.mode).toBe('production');

		// @ts-ignore - checking private property
		expect(snap.client.globals.siteId).toBe(baseConfig.client.globals.siteId);
	});

	it('starts and creates controllers when the browser blocks sessionStorage', async () => {
		const storageError = new DOMException('Access is denied', 'SecurityError');
		const throwStorageError = () => {
			throw storageError;
		};
		const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage')!;
		// jsdom swallows errors thrown from window getters, so the blocked storage throws from its methods instead
		Object.defineProperty(window, 'sessionStorage', {
			configurable: true,
			get: () => ({ getItem: throwStorageError, setItem: throwStorageError, removeItem: throwStorageError }),
		});
		const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
		const logger = new Logger({ prefix: 'Snap Preact ' });
		const errorSpy = jest.spyOn(logger, 'error');

		try {
			const snap = new Snap(
				{
					...generateBaseConfig(),
					controllers: {
						search: [{ config: { id: 'search' } }],
						autocomplete: [{ config: { id: 'ac', selector: '.athos-ac-input' } }],
					},
				},
				{ logger }
			);

			expect(snap.client).toBeDefined();
			expect(snap.tracker).toBeDefined();
			expect(window.athos.client).toBe(snap.client);
			expect(snap.controllers.search.type).toBe('search');
			expect((await snap.getController('ac')).type).toBe('autocomplete');
			expect(errorSpy).not.toHaveBeenCalled();
		} finally {
			Object.defineProperty(window, 'sessionStorage', originalDescriptor);
			warnSpy.mockRestore();
		}
	});

	it('logs the original error when the client cannot be created', () => {
		const clientError = new Error('client failed');
		const logger = new Logger({ prefix: 'Snap Preact ' });
		const errorSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});

		try {
			jest.isolateModules(() => {
				jest.doMock('@athoscommerce/snap-client', () => ({
					...jest.requireActual('@athoscommerce/snap-client'),
					Client: jest.fn(() => {
						throw clientError;
					}),
				}));
				const { Snap: IsolatedSnap } = require('./Snap');

				expect(() => new IsolatedSnap(generateBaseConfig(), { logger })).not.toThrow();
			});
		} finally {
			jest.dontMock('@athoscommerce/snap-client');
		}

		expect(errorSpy).toHaveBeenCalledTimes(1);
		expect(errorSpy).toHaveBeenCalledWith(clientError);
	});

	it('merges config found in context and prioritizes the config found in the context', () => {
		document.body.innerHTML = `<script id="athos-context">config = { client: { globals: { siteId: 'yyyyyy' } } };</script>`;
		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);

		// @ts-ignore - checking private property
		expect(snap.client.globals.siteId).toBe('yyyyyy');
	});

	it('merges contexts and prioritizes the context found in the script', () => {
		document.body.innerHTML = `<script id="athos-context">shopper = { id: 'snapdevscript' };</script>`;
		const baseConfig = generateBaseConfig();
		const contextConfig = {
			...baseConfig,
			context: {
				shopper: {
					id: 'snapdevconfig',
				},
			},
		};

		const snap = new Snap(contextConfig);
		expect(snap.context.shopper!.id).toBe('snapdevscript');
	});

	it('has mode setting functionality via cookie', () => {
		cookies.set(DEV_COOKIE, '1', 'Lax', 3600000);
		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);

		// snap passes the app mode down to the client config
		const extendedBaseConfig = { ...baseConfig };
		extendedBaseConfig.client!.config = {
			initiator: `athos/snap/preact/${version}`,
			mode: 'development',
		};

		// properties are defined
		// @ts-ignore - accessing private property
		expect(snap.config).toStrictEqual(baseConfig);

		// @ts-ignore - accessing private property
		expect(snap.mode).toBe('development');
		// @ts-ignore - accessing private property
		expect(snap.logger.mode).toBe('development');
		// @ts-ignore - accessing private property
		expect(snap.client.mode).toBe('development');

		cookies.unset(DEV_COOKIE);
	});

	describe('mode detection from NODE_ENV', () => {
		const originalNodeEnv = process.env.NODE_ENV;

		afterEach(() => {
			process.env.NODE_ENV = originalNodeEnv;
		});

		it('enters development mode and disables the client network cache when NODE_ENV is development', () => {
			process.env.NODE_ENV = 'development';
			const snap = new Snap(generateBaseConfig());

			// @ts-ignore - accessing private property
			expect(snap.mode).toBe('development');
			// @ts-ignore - accessing private property
			expect(snap.client.mode).toBe('development');
			// @ts-ignore - accessing private property
			expect(snap.client.requesters.search.configuration.cache.enabled).toBe(false);
			// @ts-ignore - accessing private property
			expect(snap.client.requesters.search.cache.config.enabled).toBe(false);
		});

		it('stays in production mode with the client network cache enabled when NODE_ENV is production', () => {
			process.env.NODE_ENV = 'production';
			const snap = new Snap(generateBaseConfig());

			// @ts-ignore - accessing private property
			expect(snap.mode).toBe('production');
			// @ts-ignore - accessing private property
			expect(snap.client.mode).toBe('production');
			// @ts-ignore - accessing private property
			expect(snap.client.requesters.search.cache.config.enabled).toBe(true);
		});
	});

	it('exposes itself globally on the window', () => {
		const baseConfig = generateBaseConfig();
		const snap = new Snap(baseConfig);
		expect(window.athos).toBeDefined();
		expect(window.athos.context).toBe(snap.context);
		expect(window.athos.client).toBe(snap.client);
	});

	it('automatically tracks the shopper id when provided', () => {
		const baseConfig = generateBaseConfig();
		const contextConfig = {
			...baseConfig,
			context: {
				shopper: {
					id: 'snapdev',
				},
			},
		};

		const tracker = new Tracker(contextConfig.client!.globals as TrackerGlobals);
		const spy = jest.spyOn(tracker.track.shopper, 'login');
		new Snap(contextConfig, { tracker });
		expect(spy).toHaveBeenCalledWith({ id: contextConfig.context.shopper.id });

		spy.mockClear();
	});

	it('automatically sets the shopper cart when provided', () => {
		const baseConfig = generateBaseConfig();
		const contextConfig = {
			...baseConfig,
			context: {
				shopper: {
					id: 'snapdev',
					cart: [
						{ parentId: 'sku1', uid: 'sku1', qty: 1, price: 100 },
						{ parentId: 'sku2', uid: 'sku2', qty: 2, price: 200 },
						{ parentId: 'sku3', uid: 'sku3', qty: 3, price: 300 },
					],
				},
			},
		};
		const snap = new Snap(contextConfig);
		expect(snap.tracker.storage.cart.get()).toEqual(contextConfig.context.shopper.cart);
	});

	it('automatically picks up the merchandising segments when provided', () => {
		const baseConfig = generateBaseConfig();
		const contextConfig = {
			...baseConfig,
			context: {
				merchandising: {
					segments: ['segment1', 'segment2'],
				},
			},
		};
		const snap = new Snap(contextConfig);
		// @ts-ignore
		expect(snap.client.globals.merchandising).toEqual(contextConfig.context.merchandising);
	});

	it('can send beacon error events from error event listener', () => {
		// Define the addEventListener method with a Jest mock function
		const events: {
			[key: string]: EventListenerOrEventListenerObject;
		} = {};
		window.addEventListener = jest.fn((event, callback) => {
			events[event] = callback;
		});
		window.removeEventListener = jest.fn((event) => {
			delete events[event];
		});

		const tracker = new Tracker(generateBaseConfig().client!.globals as TrackerGlobals);
		const spy = jest.spyOn(tracker.track, 'error');
		new Snap(generateBaseConfig(), { tracker });

		const error = new ErrorEvent('error', {
			error: new Error('test error'),
			message: 'something went wrong!',
			lineno: 1,
			filename: 'https://snapui.athoscommerce.io/test.js',
		});

		// @ts-ignore - jest event listener mock
		events.error(error);

		expect(spy).toHaveBeenCalled();
		spy.mockClear();
	});

	it('can send beacon error events using handlers.error method', () => {
		const tracker = new Tracker(generateBaseConfig().client!.globals as TrackerGlobals);
		const spy = jest.spyOn(tracker.track, 'error');
		const snap = new Snap(generateBaseConfig(), { tracker });

		const error = new ErrorEvent('error', {
			error: new Error('test error'),
			message: 'something went wrong!',
			lineno: 1,
			filename: 'https://snapui.athoscommerce.io/test.js',
		});

		snap.handlers.error(error);

		expect(spy).toHaveBeenCalled();
		spy.mockClear();
	});

	describe('creates search controllers via config', () => {
		it(`can create a search controller`, () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
								settings: {
									redirects: {
										merchandising: false,
									},
								},
							},
						},
					],
				},
			};
			const snap = new Snap(searchConfig);

			const search = snap.controllers.search;
			expect(search).toBeDefined();
			expect(search.id).toBe('search');
			expect(search.type).toBe('search');
			expect((search.config as SearchControllerConfig).settings!.redirects!.merchandising).toBe(false);

			// it has not searched and is not searching
			expect(search.store.loading).toBe(false);
			expect(search.store.loaded).toBe(false);
		});

		it(`can create multiple search controllers`, () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'searchOne',
							},
						},
						{
							config: {
								id: 'searchTwo',
							},
						},
					],
				},
			};
			const snap = new Snap(searchConfig);

			expect(snap.controllers.searchOne).toBeDefined();
			expect(snap.controllers.searchTwo).toBeDefined();
		});

		it(`logs an error when attempting to create search controller with the same id`, () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
						},
						{
							config: {
								id: 'search',
							},
						},
					],
				},
			};

			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			// valid config - no errors logged
			new Snap(searchConfig, { logger });

			expect(spy).toHaveBeenCalledWith(`Controller with id 'search' is already defined`);

			const snap = new Snap(searchConfig);

			expect(snap.controllers.search).toBeDefined();
		});

		it(`does not run the controller 'search' method when a targeter is NOT found`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-dne',
									hideTarget: true,
									component: () => {
										return Component;
									},
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals);
			const spy = jest.spyOn(client, 'search');
			const snap = new Snap(searchConfig, { client });

			const search = snap.controllers.search;
			expect(search).toBeDefined();

			await wait();

			expect(spy).toHaveBeenCalledTimes(0);
			expect(search.store.loading).toBe(false);
			expect(search.store.loaded).toBe(false);

			spy.mockClear();
		});

		it(`logs an error when targeter has invalid configuration`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									hideTarget: true,
									component: () => Component,
								},
							],
						},
					],
				},
			};

			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals);

			// valid config - no errors logged
			new Snap(searchConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(0);

			// invalid config - logs error due to missing selector

			// @ts-ignore - deleting required property
			delete searchConfig.controllers.search[0].targeters[0].selector;
			delete window.athos.controller.search;
			new Snap(searchConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(1);

			// invalid config - logs error due to missing component
			searchConfig.controllers.search[0].targeters[0].selector = '#athos-content';

			// @ts-ignore - deleting required property
			delete searchConfig.controllers.search[0].targeters[0].component;
			delete window.athos.controller.search;
			new Snap(searchConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(2);

			spy.mockClear();
		});

		it(`runs the controller 'search' method when a targeter selector is found`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									hideTarget: true,
									component: () => {
										return Component;
									},
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals);
			const spy = jest.spyOn(client, 'search');
			const snap = new Snap(searchConfig, { client });

			const search = snap.controllers.search;
			expect(search).toBeDefined();

			await waitFor(() => {
				expect(search.store.loaded).toBe(true);
			});

			expect(spy).toHaveBeenCalledTimes(1);
			expect(search.store.loading).toBe(false);
			expect(search.store.loaded).toBe(true);

			spy.mockClear();
		});

		it(`runs the onTarget function when a targeter selector is found`, async () => {
			const baseConfig = generateBaseConfig();
			const onTarget = jest.fn();

			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									hideTarget: true,
									onTarget,
									component: () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals);
			const snap = new Snap(searchConfig, { client });

			const search = snap.controllers.search;
			expect(search).toBeDefined();

			await wait();

			expect(onTarget).toHaveBeenCalledTimes(1);
		});

		it(`removes 'min-height' from target by default`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									hideTarget: true,
									component: () => {
										return Component;
									},
								},
							],
						},
					],
				},
			};

			let contentElem = document.querySelector('#athos-content');
			expect(contentElem).not.toBeNull();

			// initially element has a minHeight
			expect((contentElem as HTMLElement).style.minHeight).toBe('100vh');

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals);
			const snap = new Snap(searchConfig, { client });

			// after onTarget resolves element minHeight is removed
			await waitFor(() => expect((contentElem as HTMLElement).style.minHeight).toBe(''));
		});

		it(`will render the component before the search resolves`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									hideTarget: true,
									component: () => {
										return Component;
									},
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals, undefined, { delay: 50 });
			const snap = new Snap(searchConfig, { client });

			const search = await snap.getController('search');

			expect(search).not.toBeNull();
			expect(search.store.loaded).toBe(false);

			let injectedComponent = document.querySelector('.injectedComponent');
			expect(injectedComponent).toBeNull();

			await wait(50);

			expect(search.store.loaded).toBe(false);
			expect(search.store.loading).toBe(true);

			injectedComponent = document.querySelector('.injectedComponent');
			expect(injectedComponent).not.toBeNull();

			await wait(150);

			expect(search.store.loaded).toBe(true);
			expect(search.store.loading).toBe(false);
		});

		it(`can be configured to render the component after the search resolves using 'renderAfterSearch'`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									renderAfterSearch: true,
									hideTarget: true,
									component: () => {
										return Component;
									},
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals, undefined, { delay: 50 });
			const snap = new Snap(searchConfig, { client });

			const search = await snap.getController('search');

			expect(search).not.toBeNull();
			expect(search.store.loaded).toBe(false);

			let injectedComponent = document.querySelector('.injectedComponent');
			expect(injectedComponent).toBeNull();

			await wait(50);

			expect(search.store.loaded).toBe(false);
			expect(search.store.loading).toBe(true);

			injectedComponent = document.querySelector('.injectedComponent');
			expect(injectedComponent).toBeNull();

			await wait(150);

			expect(search.store.loaded).toBe(true);
			expect(search.store.loading).toBe(false);

			await wait(50);

			injectedComponent = document.querySelector('.injectedComponent');
			expect(injectedComponent).not.toBeNull();
		});

		it(`keeps the target content until the component renders when 'emptyTarget' is false, then replaces all of it`, async () => {
			const skeletonHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-content">${skeletonHTML}</div>`;
			const contentElem = document.querySelector('#athos-content')!;
			const firstSkeletonElem = contentElem.firstElementChild;

			const onTarget = jest.fn();
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									emptyTarget: false,
									renderAfterSearch: true,
									onTarget,
									component: () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals, undefined, { delay: 50 });
			const snap = new Snap(searchConfig, { client });
			const search = await snap.getController('search');

			// the target has been found while the search is still pending - its content is untouched
			await waitFor(() => expect(onTarget).toHaveBeenCalledTimes(1));
			expect(search.store.loading).toBe(true);
			expect(contentElem.innerHTML).toBe(skeletonHTML);

			// once rendered only the component remains - no skeleton node is reused or left behind
			await waitFor(() => expect(contentElem.innerHTML).toBe('<div class="injectedComponent">search</div>'));
			expect(contentElem.firstElementChild).not.toBe(firstSkeletonElem);
		});

		it(`clears the target content only before the first render when 'emptyTarget' is false`, async () => {
			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-content"><div class="placeholder"></div><div class="placeholder"></div></div>`;
			const contentElem = document.querySelector('#athos-content')!;

			// one component type for both renders, so the second render is a Preact update of the first
			const Content = (props: any) => <div className="content">{props.controller ? props.controller.type : 'loading'}</div>;
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									selector: '#athos-content',
									emptyTarget: false,
									renderAfterSearch: true,
									skeleton: () => Content,
									component: () => Content,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals, undefined, { delay: 50 });
			const snap = new Snap(searchConfig, { client });
			const search = await snap.getController('search');

			// the skeleton render replaces the existing content while the search is pending
			await waitFor(() => expect(contentElem.innerHTML).toBe('<div class="content">loading</div>'));
			expect(search.store.loading).toBe(true);

			// the component render updates the DOM Snap rendered rather than clearing it
			await waitFor(() => expect(contentElem.innerHTML).toBe('<div class="content">search</div>'));
		});

		it(`runs the controller 'search' method when prefetch is set when selector not found`, async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
							targeters: [
								{
									prefetch: true,
									selector: '#athos-dne',
									hideTarget: true,
									component: () => {
										return Component;
									},
								},
							],
						},
					],
				},
			};

			const client = new MockClient(searchConfig.client!.globals as ClientGlobals);
			const spy = jest.spyOn(client, 'search');
			const snap = new Snap(searchConfig, { client });

			const search = snap.controllers.search;
			expect(search).toBeDefined();

			await wait();

			expect(spy).toHaveBeenCalledTimes(1);
			expect(search.store.loading).toBe(false);
			expect(search.store.loaded).toBe(true);

			spy.mockClear();
		});

		describe('early search keyed on the page context', () => {
			const createSnap = (targeterConfig: { prefetch?: boolean } = {}) => {
				const baseConfig = generateBaseConfig();
				const component = jest.fn(() => Component);
				const searchConfig: SnapConfig = {
					...baseConfig,
					controllers: {
						search: [
							{
								config: {
									id: 'search',
								},
								targeters: [
									{
										...targeterConfig,
										selector: '#athos-dne',
										component,
									},
								],
							},
						],
					},
				};

				const client = new MockClient(searchConfig.client!.globals as ClientGlobals);
				const searchSpy = jest.spyOn(client, 'search');
				const categorySpy = jest.spyOn(client, 'category');
				const snap = new Snap(searchConfig, { client });

				return { snap, component, searchSpy, categorySpy };
			};

			it(`runs the search early when page.type is 'search'`, async () => {
				document.body.innerHTML = `<script id="athos-context">page = { type: 'search' };</script>`;
				const { snap, component, searchSpy, categorySpy } = createSnap();

				await wait();

				expect(searchSpy).toHaveBeenCalledTimes(1);
				expect(categorySpy).not.toHaveBeenCalled();
				expect(component).toHaveBeenCalledTimes(1);
				expect(snap.controllers.search.store.loaded).toBe(true);
			});

			it(`runs the category search early when page.type is 'category'`, async () => {
				document.body.innerHTML = `<script id="athos-context">page = { type: 'category' };</script>`;
				const { snap, component, searchSpy, categorySpy } = createSnap();

				await wait();

				expect(categorySpy).toHaveBeenCalledTimes(1);
				expect(searchSpy).not.toHaveBeenCalled();
				expect(component).toHaveBeenCalledTimes(1);
				expect(snap.controllers.search.store.loaded).toBe(true);
			});

			it('does not normalize the case or whitespace of page.type', async () => {
				document.body.innerHTML = `<script id="athos-context">page = { type: 'Category ' };</script>`;
				const { snap, component, searchSpy, categorySpy } = createSnap();

				await wait();

				// matches SearchController, which only accepts the exact 'search' and 'category' values
				expect(searchSpy).not.toHaveBeenCalled();
				expect(categorySpy).not.toHaveBeenCalled();
				expect(component).not.toHaveBeenCalled();
				expect(snap.controllers.search.store.loaded).toBe(false);
			});

			it(`does not run the search early when page.type is 'product'`, async () => {
				document.body.innerHTML = `<script id="athos-context">page = { type: 'product' };</script>`;
				const { snap, component, searchSpy, categorySpy } = createSnap();

				await wait();

				expect(searchSpy).not.toHaveBeenCalled();
				expect(categorySpy).not.toHaveBeenCalled();
				expect(component).not.toHaveBeenCalled();
				expect(snap.controllers.search.store.loaded).toBe(false);
			});

			it('does not run the search early when page is a string', async () => {
				document.body.innerHTML = `<script id="athos-context">page = "404";</script>`;
				const { component, searchSpy, categorySpy } = createSnap();

				await wait();

				expect(searchSpy).not.toHaveBeenCalled();
				expect(categorySpy).not.toHaveBeenCalled();
				expect(component).not.toHaveBeenCalled();
			});

			it('does not run the search early when the targeter sets prefetch to false', async () => {
				document.body.innerHTML = `<script id="athos-context">page = { type: 'search' };</script>`;
				const { component, searchSpy, categorySpy } = createSnap({ prefetch: false });

				await wait();

				expect(searchSpy).not.toHaveBeenCalled();
				expect(categorySpy).not.toHaveBeenCalled();
				expect(component).not.toHaveBeenCalled();
			});
		});
	});

	describe('creates autocomplete controllers via config', () => {
		it(`can create an autocomplete controller`, async () => {
			const baseConfig = generateBaseConfig();
			const acConfig = {
				...baseConfig,
				controllers: {
					autocomplete: [
						{
							config: {
								id: 'ac',
								selector: '.ss-ac-input',
								settings: {
									initializeFromUrl: false,
								},
							},
						},
					],
				},
			};
			const snap = new Snap(acConfig);

			const autocomplete = await snap.getController('ac');
			expect(autocomplete.id).toBe('ac');
			expect(autocomplete.type).toBe('autocomplete');
			expect((autocomplete.config as AutocompleteControllerConfig).settings!.initializeFromUrl).toBe(false);

			// it has not searched and is not searching
			expect(autocomplete.store.loading).toBe(false);
			expect(autocomplete.store.loaded).toBe(false);
		});

		it(`can create multiple autocomplete controllers`, async () => {
			const baseConfig = generateBaseConfig();
			const acConfig = {
				...baseConfig,
				controllers: {
					autocomplete: [
						{
							config: {
								selector: '.ss-ac-input-one',
								id: 'acOne',
							},
						},
						{
							config: {
								selector: '.ss-ac-input-two',
								id: 'acTwo',
							},
						},
					],
				},
			};
			const snap = new Snap(acConfig);
			const [acOne, acTwo] = await snap.getControllers('acOne', 'acTwo');
			expect(acOne.id).toBe('acOne');
			expect(acOne.type).toBe('autocomplete');
			expect(acTwo.id).toBe('acTwo');
			expect(acTwo.type).toBe('autocomplete');
		});

		it(`logs an error when targeter has invalid configuration`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><input type="text" class="ss-ac-input"/>`;

			const acConfig = {
				...baseConfig,
				controllers: {
					autocomplete: [
						{
							config: {
								selector: '.ss-ac-input',
								id: 'ac',
							},
							targeters: [
								{
									selector: '.ss-ac-input',
									hideTarget: true,
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(acConfig.client!.globals as ClientGlobals);
			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			new Snap(acConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(0);
			// @ts-ignore - deleting required property
			delete acConfig.controllers.autocomplete[0].targeters[0].selector;
			new Snap(acConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(1);

			acConfig.controllers.autocomplete[0].targeters[0].selector = '#athos-content';
			// @ts-ignore - deleting required property
			delete acConfig.controllers.autocomplete[0].targeters[0].component;
			new Snap(acConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(2);

			spy.mockClear();
		});

		it(`creates targeter provided in config`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><input type="text" class="ss-ac-input"/>`;

			const acConfig = {
				...baseConfig,
				controllers: {
					autocomplete: [
						{
							config: {
								selector: '.ss-ac-input',
								id: 'ac',
							},
							targeters: [
								{
									name: 'acTarget',
									selector: '.ss-ac-input',
									hideTarget: true,
									component: async () => Component,
								},
							],
						},
					],
				},
			};
			const client = new MockClient(acConfig.client!.globals as ClientGlobals);
			const snap = new Snap(acConfig, { client });
			const ac = await snap.getController('ac');
			await wait();
			expect(ac.id).toBe('ac');
			expect(ac.targeters.acTarget).toBeDefined();
			expect((ac.store as AutocompleteStore).state.input).toBeUndefined();
		});

		it(`runs the onTarget function when a targeter selector is found`, async () => {
			const baseConfig = generateBaseConfig();
			const onTarget = jest.fn();

			document.body.innerHTML = `<script id="athos-context"></script><input type="text" class="ss-ac-input"/>`;

			const acConfig = {
				...baseConfig,
				controllers: {
					autocomplete: [
						{
							config: {
								selector: '.ss-ac-input',
								id: 'ac',
							},
							targeters: [
								{
									selector: '.ss-ac-input',
									hideTarget: true,
									component: async () => Component,
									onTarget,
								},
							],
						},
					],
				},
			};
			const client = new MockClient(acConfig.client!.globals as ClientGlobals);
			const snap = new Snap(acConfig, { client });
			await snap.getController('ac');
			await wait();
			expect(onTarget).toHaveBeenCalledTimes(1);
		});
	});

	describe('creates finder controllers via config', () => {
		it(`can create a finder controller`, async () => {
			const baseConfig = generateBaseConfig();
			const finderConfig = {
				...baseConfig,
				controllers: {
					finder: [
						{
							config: {
								id: 'finder',
								url: '/',
								fields: [
									{
										field: 'ss_category_hierarchy',
									},
								],
							},
						},
					],
				},
			};
			const snap = new Snap(finderConfig);

			const finder = await snap.getController('finder');
			expect(finder.id).toBe('finder');
			expect(finder.type).toBe('finder');

			// it has not searched and is not searching
			expect(finder.store.loading).toBe(false);
			expect(finder.store.loaded).toBe(false);
		});

		it(`can create multiple finder controllers`, async () => {
			const baseConfig = generateBaseConfig();
			const finderConfig = {
				...baseConfig,
				controllers: {
					finder: [
						{
							config: {
								id: 'finderOne',
								url: '/',
								fields: [
									{
										field: 'ss_category_hierarchy',
									},
								],
							},
						},
						{
							config: {
								id: 'finderTwo',
								url: '/',
								fields: [
									{
										field: 'ss_category_hierarchy',
									},
								],
							},
						},
					],
				},
			};
			const snap = new Snap(finderConfig);
			const [finderOne, finderTwo] = await snap.getControllers('finderOne', 'finderTwo');
			expect(finderOne.id).toBe('finderOne');
			expect(finderOne.type).toBe('finder');
			expect(finderTwo.id).toBe('finderTwo');
			expect(finderTwo.type).toBe('finder');
		});

		it(`logs an error when targeter has invalid configuration`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-finder-hierarchy"></div>`;

			const finderConfig = {
				...baseConfig,
				controllers: {
					finder: [
						{
							config: {
								id: 'finder',
								url: '/',
								fields: [
									{
										field: 'ss_category_hierarchy',
									},
								],
							},
							targeters: [
								{
									name: 'finder_hierarchy',
									selector: '#athos-finder-hierarchy',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(finderConfig.client!.globals as ClientGlobals);
			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			new Snap(finderConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(0);

			// @ts-ignore - deleting required property
			delete finderConfig.controllers.finder[0].targeters[0].selector;
			new Snap(finderConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(1);

			finderConfig.controllers.finder[0].targeters[0].selector = '#athos-content';
			// @ts-ignore - deleting required property
			delete finderConfig.controllers.finder[0].targeters[0].component;
			new Snap(finderConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(2);

			spy.mockClear();
		});

		it(`creates targeter provided in config`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-finder-hierarchy"></div>`;

			const finderConfig = {
				...baseConfig,
				controllers: {
					finder: [
						{
							config: {
								id: 'finder',
								url: '/',
								fields: [
									{
										field: 'ss_category_hierarchy',
									},
								],
							},
							targeters: [
								{
									name: 'finderTargeter',
									selector: '#athos-finder-hierarchy',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(finderConfig.client!.globals as ClientGlobals);
			const snap = new Snap(finderConfig, { client });
			const finder = await snap.getController('finder');
			await wait();
			expect(finder.id).toBe('finder');
			expect(finder.targeters.finderTargeter).toBeDefined();
		});

		it(`runs the onTarget function when a targeter selector is found`, async () => {
			const baseConfig = generateBaseConfig();
			const onTarget = jest.fn();

			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-finder-hierarchy"></div>`;

			const finderConfig = {
				...baseConfig,
				controllers: {
					finder: [
						{
							config: {
								id: 'finder',
								url: '/',
								fields: [
									{
										field: 'ss_category_hierarchy',
									},
								],
							},
							targeters: [
								{
									name: 'finderTargeter',
									selector: '#athos-finder-hierarchy',
									component: async () => Component,
									onTarget,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(finderConfig.client!.globals as ClientGlobals);
			const snap = new Snap(finderConfig, { client });
			await snap.getController('finder');
			await wait();
			expect(onTarget).toHaveBeenCalledTimes(1);
		});
	});

	describe('creates chat controllers via config', () => {
		it(`can create a chat controller`, async () => {
			const baseConfig = generateBaseConfig();
			const chatConfig = {
				...baseConfig,
				controllers: {
					chat: [
						{
							config: {
								id: 'chat',
							},
						},
					],
				},
			};

			const client = new MockClient(chatConfig.client!.globals as ClientGlobals);
			const snap = new Snap(chatConfig, { client });

			const chat = await snap.getController('chat');
			expect(chat.id).toBe('chat');
			expect(chat.type).toBe('chat');

			// chat does not react to browser history state changes
			expect(chat.urlManager.detached).toBeDefined();

			// it has not searched and is not searching
			expect(chat.store.loading).toBe(false);
			expect(chat.store.loaded).toBe(false);
		});

		it(`can create multiple chat controllers`, async () => {
			const baseConfig = generateBaseConfig();
			const chatConfig = {
				...baseConfig,
				controllers: {
					chat: [
						{
							config: {
								id: 'chatOne',
							},
						},
						{
							config: {
								id: 'chatTwo',
							},
						},
					],
				},
			};

			const client = new MockClient(chatConfig.client!.globals as ClientGlobals);
			const snap = new Snap(chatConfig, { client });
			const [chatOne, chatTwo] = await snap.getControllers('chatOne', 'chatTwo');
			expect(chatOne.id).toBe('chatOne');
			expect(chatOne.type).toBe('chat');
			expect(chatTwo.id).toBe('chatTwo');
			expect(chatTwo.type).toBe('chat');
		});

		it(`logs an error when targeter has invalid configuration`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-chat"></div>`;

			const chatConfig = {
				...baseConfig,
				controllers: {
					chat: [
						{
							config: {
								id: 'chat',
							},
							targeters: [
								{
									name: 'chatTargeter',
									selector: '#athos-chat',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(chatConfig.client!.globals as ClientGlobals);
			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			new Snap(chatConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(0);

			// @ts-ignore - deleting required property
			delete chatConfig.controllers.chat[0].targeters[0].selector;
			new Snap(chatConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(1);

			chatConfig.controllers.chat[0].targeters[0].selector = '#athos-chat';
			// @ts-ignore - deleting required property
			delete chatConfig.controllers.chat[0].targeters[0].component;
			new Snap(chatConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(2);

			spy.mockClear();
		});

		it(`creates targeter provided in config`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><div id="athos-chat"></div>`;

			const chatConfig = {
				...baseConfig,
				controllers: {
					chat: [
						{
							config: {
								id: 'chat',
							},
							targeters: [
								{
									name: 'chatTargeter',
									selector: '#athos-chat',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(chatConfig.client!.globals as ClientGlobals);
			const snap = new Snap(chatConfig, { client });
			const chat = await snap.getController('chat');
			await wait();
			expect(chat.id).toBe('chat');
			expect(chat.targeters.chatTargeter).toBeDefined();
		});

		it(`injects into an appended element when targeting body`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script>`;

			const chatConfig = {
				...baseConfig,
				controllers: {
					chat: [
						{
							config: {
								id: 'chat',
							},
							targeters: [
								{
									name: 'chatTargeter',
									selector: 'body',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(chatConfig.client!.globals as ClientGlobals);
			const snap = new Snap(chatConfig, { client });
			await snap.getController('chat');

			await waitFor(() => {
				const injected = document.querySelector('body > .ss__chat--target');
				expect(injected).not.toBeNull();
				expect(injected?.querySelector('.injectedComponent')).not.toBeNull();
			});
		});

		it(`supports a second targeter at a custom selector without emptying or hiding the host`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><nav id="nav"><a class="nav-link" href="/">Home</a></nav>`;

			const chatConfig = {
				...baseConfig,
				controllers: {
					chat: [
						{
							config: {
								id: 'chat',
							},
							targeters: [
								{
									name: 'chatButtonTargeter',
									selector: '#nav',
									component: async () => Component,
								},
								{
									name: 'chatTargeter',
									selector: 'body',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(chatConfig.client!.globals as ClientGlobals);
			const snap = new Snap(chatConfig, { client });
			const chat = await snap.getController('chat');

			await waitFor(() => {
				// the host keeps its own children and gets an appended container
				const nav = document.querySelector('#nav') as HTMLElement;
				expect(nav.querySelector('.nav-link')).not.toBeNull();
				expect(nav.style.visibility).not.toBe('hidden');

				const inlineInjected = nav.querySelector(':scope > .ss__chat--inline-target');
				expect(inlineInjected).not.toBeNull();
				expect(inlineInjected?.querySelector('.injectedComponent')).not.toBeNull();

				// the body targeter still renders alongside it
				expect(document.querySelector('body > .ss__chat--target .injectedComponent')).not.toBeNull();
			});

			// both targeters registered on the single chat controller
			expect(chat.targeters.chatButtonTargeter).toBeDefined();
			expect(chat.targeters.chatTargeter).toBeDefined();
		});
	});

	describe('creates recommendation controllers via config', () => {
		it(`can create a recommendation controller`, async () => {
			const baseConfig = generateBaseConfig();
			const recommendationConfig = {
				...baseConfig,
				controllers: {
					recommendation: [
						{
							config: {
								id: 'trendingRecs',
								tag: 'trending',
							},
						},
					],
				},
			};
			const snap = new Snap(recommendationConfig);

			const finder = await snap.getController('trendingRecs');
			expect(finder.id).toBe('trendingRecs');
			expect(finder.type).toBe('recommendation');

			// it has not searched and is not searching
			expect(finder.store.loading).toBe(false);
			expect(finder.store.loaded).toBe(false);
		});

		it(`can create multiple recommendation controllers`, async () => {
			const baseConfig = generateBaseConfig();
			const recommendationConfig = {
				...baseConfig,
				controllers: {
					recommendation: [
						{
							config: {
								id: 'trendingRecsOne',
								tag: 'trending',
							},
						},
						{
							config: {
								id: 'trendingRecsTwo',
								tag: 'trending',
							},
						},
					],
				},
			};
			const snap = new Snap(recommendationConfig);
			const [trendingRecsOne, trendingRecsTwo] = await snap.getControllers('trendingRecsOne', 'trendingRecsTwo');
			expect(trendingRecsOne.id).toBe('trendingRecsOne');
			expect(trendingRecsOne.type).toBe('recommendation');
			expect(trendingRecsTwo.id).toBe('trendingRecsTwo');
			expect(trendingRecsTwo.type).toBe('recommendation');
		});

		it(`logs an error when targeter has invalid configuration`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><div id="ss-trending-recs"></div>`;

			const recommendationConfig = {
				...baseConfig,
				controllers: {
					recommendation: [
						{
							config: {
								id: 'trendingRecs',
								tag: 'trending',
							},
							targeters: [
								{
									name: 'recsTargeter',
									selector: '#ss-trending-recs',
									component: async () => Component,
								},
							],
						},
					],
				},
			};

			const client = new MockClient(recommendationConfig.client!.globals as ClientGlobals);
			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			new Snap(recommendationConfig, { client, logger });
			await wait();
			expect(spy).toHaveBeenCalledTimes(0);

			// @ts-ignore - deleting required property
			delete recommendationConfig.controllers.recommendation[0].targeters[0].selector;
			new Snap(recommendationConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(1);

			recommendationConfig.controllers.recommendation[0].targeters[0].selector = '#ss-trending-recs';
			// @ts-ignore - deleting required property
			delete recommendationConfig.controllers.recommendation[0].targeters[0].component;
			new Snap(recommendationConfig, { client, logger });
			expect(spy).toHaveBeenCalledTimes(2);

			spy.mockClear();
		});

		it(`creates targeter provided in config`, async () => {
			const baseConfig = generateBaseConfig();
			document.body.innerHTML = `<script id="athos-context"></script><div id="ss-trending-recs"></div>`;

			const recommendationConfig = {
				...baseConfig,
				controllers: {
					recommendation: [
						{
							config: {
								id: 'trendingRecs',
								tag: 'trending',
							},
							targeters: [
								{
									name: 'recsTargeter',
									selector: '#ss-trending-recs',
									component: async () => Component,
								},
							],
						},
					],
				},
			};
			const client = new MockClient(recommendationConfig.client!.globals as ClientGlobals);
			const snap = new Snap(recommendationConfig, { client });
			const recommendation = await snap.getController('trendingRecs');
			await wait();
			expect(recommendation.id).toBe('trendingRecs');
			expect(recommendation.targeters.recsTargeter).toBeDefined();
		});

		it(`runs the onTarget function when a targeter selector is found`, async () => {
			const baseConfig = generateBaseConfig();
			const onTarget = jest.fn();

			document.body.innerHTML = `<script id="athos-context"></script><div id="ss-trending-recs"></div>`;

			const recommendationConfig = {
				...baseConfig,
				controllers: {
					recommendation: [
						{
							config: {
								id: 'trendingRecs',
								tag: 'trending',
							},
							targeters: [
								{
									name: 'recsTargeter',
									selector: '#ss-trending-recs',
									component: async () => Component,
									onTarget,
								},
							],
						},
					],
				},
			};
			const client = new MockClient(recommendationConfig.client!.globals as ClientGlobals);
			const snap = new Snap(recommendationConfig, { client });
			await snap.getController('trendingRecs');
			await wait();
			expect(onTarget).toHaveBeenCalledTimes(1);
		});
	});

	describe('creates the quickview manager via config', () => {
		it('creates a quickview manager from the quickview config', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({ ...baseConfig, quickview: { config: { id: 'quickview' } } });

			expect(snap['quickviewManager']).toBeDefined();
			expect(snap['quickviewManager']!.type).toBe('quickview');
			expect(snap['quickviewManager']!.config.id).toBe('quickview');
		});

		it('defaults the manager config when none is provided', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({ ...baseConfig, quickview: {} });

			expect(snap['quickviewManager']!.config.id).toBe('quickview');
		});

		it('does not create a manager when there is no quickview config', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);

			expect(snap['quickviewManager']).toBeUndefined();
		});

		it('passes the manager to controllers as the quickview service', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({
				...baseConfig,
				quickview: { config: { id: 'quickview' } },
				controllers: {
					search: [{ config: { id: 'search' } }],
				},
			});

			// created ahead of the controllers, so the service is there from construction
			const search = await snap.getController('search');
			expect(search.quickviewManager).toBe(snap['quickviewManager']);

			const autocomplete = await snap.createController('autocomplete', { id: 'ac', selector: '#ac-input' });
			expect(autocomplete.quickviewManager).toBe(snap['quickviewManager']);
		});

		it('leaves controllers without a manager when there is no quickview config', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({
				...baseConfig,
				controllers: {
					search: [{ config: { id: 'search' } }],
				},
			});

			const search = await snap.getController('search');
			expect(search.quickviewManager).toBeUndefined();
		});

		it('creates a chat quickview manager whenever chat controllers are configured', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({
				...baseConfig,
				controllers: {
					chat: [{ config: { id: 'chat' } }],
				},
			});

			// no quickview config — the chat manager exists anyway (chat renders the quickview
			// inline in its secondary window and needs no component target), while the
			// body-modal manager does not
			expect(snap['quickviewManager']).toBeUndefined();
			expect(snap['chatQuickviewManager']).toBeDefined();

			const chat = await snap.getController('chat');
			expect(chat.quickviewManager).toBe(snap['chatQuickviewManager']);
		});

		it('leaves non-chat controllers without a manager when only chat is configured', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({
				...baseConfig,
				controllers: {
					search: [{ config: { id: 'search' } }],
					chat: [{ config: { id: 'chat' } }],
				},
			});

			const search = await snap.getController('search');
			expect(search.quickviewManager).toBeUndefined();

			const chat = await snap.getController('chat');
			expect(chat.quickviewManager).toBe(snap['chatQuickviewManager']);
		});

		it('gives chat its own manager with inherited settings when a quickview config exists', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap({
				...baseConfig,
				quickview: { config: { id: 'quickview', settings: { imagesField: 'gallery' } } },
				controllers: {
					search: [{ config: { id: 'search' } }],
					chat: [{ config: { id: 'chat' } }],
				},
			});

			const search = await snap.getController('search');
			const chat = await snap.getController('chat');

			// chat's manager owns a separate store so opening the chat panel can't open the body modal
			expect(search.quickviewManager).toBe(snap['quickviewManager']);
			expect(chat.quickviewManager).toBe(snap['chatQuickviewManager']);
			expect(chat.quickviewManager).not.toBe(snap['quickviewManager']);
			expect(chat.quickviewManager!.store).not.toBe(snap['quickviewManager']!.store);

			// settings inherit from the quickview config
			expect(snap['chatQuickviewManager']!.config.settings?.imagesField).toBe('gallery');
		});

		it('renders a targeted component with the manager', async () => {
			const baseConfig = generateBaseConfig();

			const QuickviewComponent = jest.fn((_props: Record<string, unknown>) => null);
			const snap = new Snap({
				...baseConfig,
				quickview: {
					config: { id: 'quickview' },
					targeters: [{ selector: '#athos-content', component: () => QuickviewComponent }],
				},
			});

			// the component import/render is deferred until the first open
			await wait(50);
			expect(QuickviewComponent).not.toHaveBeenCalled();

			snap['quickviewManager']!.open();
			await wait(50);

			expect(QuickviewComponent).toHaveBeenCalled();
			expect(QuickviewComponent.mock.calls[0][0]).toEqual(expect.objectContaining({ quickviewManager: snap['quickviewManager'], snap }));
		});

		it('logs an error when a quickview targeter is missing a selector or component', async () => {
			const baseConfig = generateBaseConfig();
			const logger = new Logger();
			const spy = jest.spyOn(logger, 'error');

			// @ts-ignore - intentionally invalid targeter
			new Snap({ ...baseConfig, quickview: { targeters: [{ component: () => Component }] } }, { logger });
			expect(spy).toHaveBeenCalledTimes(1);

			// @ts-ignore - intentionally invalid targeter
			new Snap({ ...baseConfig, quickview: { targeters: [{ selector: '#athos-content' }] } }, { logger });
			expect(spy).toHaveBeenCalledTimes(2);
		});
	});

	describe('creates eventManager', () => {
		it('creates eventManager on snap instance and adds functions to window', () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);

			expect(snap.eventManager).toBeDefined();
			expect(snap.eventManager.events).toBeDefined();
			expect(snap.eventManager.fire).toBeDefined();
			expect(snap.eventManager.on).toBeDefined();

			expect(window.athos.on).toBeDefined();
			expect(window.athos.fire).toBeDefined();

			const func = jest.fn();

			const data = { test: true };
			snap.eventManager.on('testEvent', (data) => func(data));

			expect(func).not.toHaveBeenCalled();

			snap.eventManager.fire('testEvent', data);

			expect(func).toHaveBeenCalledWith(data);
		});
	});

	describe(`the 'getInstantiator' method`, () => {
		it('rejects if requested instantiator does not exist', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);

			await expect(async () => {
				await snap.getInstantiator('recommendation');
			}).rejects.toBe(`getInstantiator could not find instantiator with id: recommendation`);
		});

		it('returns an instantiator when the requested id exists', async () => {
			const baseConfig = generateBaseConfig();
			const instantiatorConfig = {
				...baseConfig,
				instantiators: {
					recommendation: {
						components: {
							thing: () => Component,
						},
						config: {
							branch: 'production',
						},
					},
				},
			};

			const snap = new Snap(instantiatorConfig);

			const instantiator = await snap.getInstantiator('recommendation');
			expect(instantiator).toBeDefined();
			expect(instantiator.config.config?.branch).toBe('production');
		});
	});

	describe(`the 'getController(s)' method`, () => {
		it('rejects if requested controller does not exist', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);

			await expect(async () => {
				await snap.getController('search');
			}).rejects.toBe(`getController could not find controller with id: search`);
		});

		it('returns a controller with the requested id when it exists', async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'search',
							},
						},
					],
				},
			};
			const snap = new Snap(searchConfig);

			const search = await snap.getController('search');
			expect(search).toBeDefined();
			expect(search.id).toBe('search');
		});

		it('rejects if requested controller does not exist', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);

			await expect(async () => {
				await snap.getControllers('searchOne', 'searchTwo');
			}).rejects.toBe(`getController could not find controller with id: searchOne`);
		});

		it('rejects if requested controller does not exist', async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'searchOne',
							},
						},
					],
				},
			};
			const snap = new Snap(searchConfig);

			await expect(async () => {
				await snap.getControllers('searchOne', 'searchTwo');
			}).rejects.toBe(`getController could not find controller with id: searchTwo`);
		});

		it('returns controllers with the requested ids when they exists', async () => {
			const baseConfig = generateBaseConfig();
			const searchConfig = {
				...baseConfig,
				controllers: {
					search: [
						{
							config: {
								id: 'searchOne',
							},
						},
						{
							config: {
								id: 'searchTwo',
							},
						},
					],
				},
			};
			const snap = new Snap(searchConfig);

			const [searchOne, searchTwo] = await snap.getControllers('searchOne', 'searchTwo');
			expect(searchOne).toBeDefined();
			expect(searchOne.id).toBe('searchOne');
			expect(searchTwo).toBeDefined();
			expect(searchTwo.id).toBe('searchTwo');
		});
	});

	describe(`the 'createController' method`, () => {
		it('can create a search controller', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);
			const searchConfig = {
				id: 's',
			};

			const search = await snap.createController('search', searchConfig);
			expect(search.id).toBe(searchConfig.id);
			expect(search.type).toBe('search');
		});

		it('can create an autocomplete controller', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);
			const autocompleteConfig = {
				id: 'ac',
			};

			const autocomplete = await snap.createController('autocomplete', autocompleteConfig);
			expect(autocomplete.id).toBe(autocompleteConfig.id);
			expect(autocomplete.type).toBe('autocomplete');
		});

		it('can create a finder controller', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);
			const finderConfig = {
				id: 'f',
			};

			const finder = await snap.createController('finder', finderConfig);
			expect(finder.id).toBe(finderConfig.id);
			expect(finder.type).toBe('finder');
		});

		it('can create a recommendation controller', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);
			const recommendationConfig = {
				tag: 'profile',
				id: 'rec',
			};

			const recommendation = await snap.createController('recommendation', recommendationConfig);
			expect(recommendation.id).toBe(recommendationConfig.id);
			expect(recommendation.type).toBe('recommendation');
		});

		it('executes an optional callback function when creating a controller', async () => {
			const baseConfig = generateBaseConfig();
			const snap = new Snap(baseConfig);
			const searchConfig = {
				id: 's',
			};

			const callback = jest.fn();
			const search = await snap.createController('search', searchConfig, undefined, undefined, undefined, callback);
			expect(callback).toHaveBeenCalledTimes(1);
			expect(callback).toHaveBeenCalledWith(search);
		});
	});
});
