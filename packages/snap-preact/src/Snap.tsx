import { h, render } from 'preact';
import type { VNode } from 'preact';
import deepmerge from 'deepmerge';
import { isPlainObject } from 'is-plain-object';
import { configure as configureMobx, when } from 'mobx';

import { Client } from '@athoscommerce/snap-client';
import { Logger } from '@athoscommerce/snap-logger';
import { Tracker } from '@athoscommerce/snap-tracker';
import { AppMode, version, getContext, DomTargeter, url, cookies, featureFlags } from '@athoscommerce/snap-toolbox';
import { ControllerTypes, QuickviewManager } from '@athoscommerce/snap-controller';
import { EventManager } from '@athoscommerce/snap-event-manager';

import { getInitialUrlState } from './getInitialUrlState/getInitialUrlState';

import type { ClientConfig, ClientGlobals } from '@athoscommerce/snap-client';
import type {
	Controllers,
	AbstractController,
	AutocompleteController,
	SearchControllerConfig,
	ChatControllerConfig,
	AutocompleteControllerConfig,
	FinderControllerConfig,
	RecommendationControllerConfig,
	ControllerConfigs,
	ContextVariables,
	ChatController,
} from '@athoscommerce/snap-controller';
import type { TrackerConfig, TrackerGlobals, TrackErrorEvent } from '@athoscommerce/snap-tracker';
import type { Target, OnTarget } from '@athoscommerce/snap-toolbox';
import type { UrlTranslatorConfig } from '@athoscommerce/snap-url-manager';

import { default as createSearchController } from './create/createSearchController';
import type { QuickviewManagerConfig, QuickviewManagerServices } from '@athoscommerce/snap-controller';
import type { RecommendationInstantiator, RecommendationInstantiatorConfig } from './Instantiators/RecommendationInstantiator';
import type { SnapControllerServices, SnapControllerConfig, InitialUrlConfig, SnapFeatures } from './types';
import { applyChatTargetInject, configureSnapFeatures } from './utils';
import { setupEvents } from './setupEvents';
import type { TemplatesStore } from './Templates/Stores/TemplateStore';

// configure MobX
configureMobx({ useProxies: 'never', isolateGlobalState: true, enforceActions: 'never' });

export const BRANCH_COOKIE = 'athosBranch';
export const BRANCH_PARAM = 'athos-preview';
export const DEV_COOKIE = 'athos-Dev';
export const STYLESHEET_CLASSNAME = 'athos-snap-bundle-styles';

export type ExtendedTarget = Target & {
	name?: string;
	controller?: AbstractController;
	component?: () => Promise<any> | any;
	skeleton?: () => Promise<any> | any;
	props?: {
		[propName: string]: any;
	};
	onTarget?: OnTarget;
	prefetch?: boolean;
	renderAfterSearch?: boolean;
};

export type SnapConfigControllerDefinition<ControllerConfig> = {
	config: ControllerConfig;
	targeters?: ExtendedTarget[];
	services?: SnapControllerServices;
	url?: UrlTranslatorConfig & {
		initial?: InitialUrlConfig;
	};
	context?: ContextVariables;
};

export type SnapConfig = {
	features?: SnapFeatures;
	mode?: keyof typeof AppMode | AppMode;
	context?: ContextVariables;
	url?: UrlTranslatorConfig;
	client?: {
		globals?: Partial<ClientGlobals>;
		config?: ClientConfig;
	};
	tracker?: {
		globals?: TrackerGlobals;
		config?: TrackerConfig;
	};
	instantiators?: {
		recommendation?: RecommendationInstantiatorConfig;
	};
	controllers?: {
		search?: SnapConfigControllerDefinition<SearchControllerConfig>[];
		chat?: SnapConfigControllerDefinition<ChatControllerConfig>[];
		autocomplete?: SnapConfigControllerDefinition<AutocompleteControllerConfig>[];
		finder?: SnapConfigControllerDefinition<FinderControllerConfig>[];
		recommendation?: SnapConfigControllerDefinition<RecommendationControllerConfig>[];
	};
	// The quickview manager is not a controller — it coordinates the shared quickview modal on
	// behalf of whichever controller opened it. See snap-controller's Quickview/QuickviewManager.
	quickview?: {
		config?: QuickviewManagerConfig;
		targeters?: ExtendedTarget[];
		services?: Partial<QuickviewManagerServices>;
	};
};

export type SnapServices = {
	client?: Client;
	tracker?: Tracker;
	logger?: Logger;
	templatesStore?: TemplatesStore;
};

const MAX_PARENT_LEVELS = 3;
const COMPONENT_ERROR = `Uncaught Error - Invalid value passed as the component.
This usually happens when you pass a JSX Element, and not a function that returns the component, in the snap config. 
		
		instead of - 

	targeters: [
		{
			selector: '#athos-content',
			hideTarget: true,
			component: <Content/>,
		},
	]

		or - 

	targeters: [
		{
			selector: '#athos-content',
			hideTarget: true,
			component: Content,
		},
	]

		please try - 

	targeters: [
		{
			selector: '#athos-content',
			hideTarget: true,
			component: () => Content
		},
	]

The error above happened in the following targeter in the Snap Config`;

// elements Snap has rendered into - an `emptyTarget: false` target is only cleared before the first render
const renderedTargetElems = new WeakSet<Element>();

// A target with `emptyTarget: false` keeps its content (such as a server-rendered skeleton) when it is found.
// Preact's first render into a non-empty element reuses existing nodes and leaves the rest behind, so the
// content is cleared in the same task as the first render - nothing is painted in between.
const renderIntoTarget = (vnode: VNode, target: Target, elem: Element) => {
	if (target.emptyTarget === false && !renderedTargetElems.has(elem)) {
		while (elem.firstChild) elem.removeChild(elem.firstChild);
	}
	renderedTargetElems.add(elem);
	render(vnode, elem);
};

export class Snap {
	private mode = AppMode.production;
	private config: SnapConfig;
	private _instantiatorPromises: {
		[instantiatorId: string]: Promise<RecommendationInstantiator>;
	} = {};
	private _controllerPromises: {
		[controllerConfigId: string]: Promise<Controllers>;
	} = {};

	public logger!: Logger;
	public client!: Client;
	public tracker!: Tracker;
	public context: ContextVariables;
	public controllers: {
		[controllerConfigId: string]: Controllers;
	} = {};

	public eventManager: EventManager;
	public templates?: TemplatesStore;
	private quickviewManager?: QuickviewManager;
	// Chat renders the quickview inline in its secondary window, driven by its own store's
	// `isOpen` flag — a separate manager instance from the body modal's so opening the chat
	// panel can never open the modal (and vice versa).
	private chatQuickviewManager?: QuickviewManager;

	public getInstantiator = (id: string): Promise<RecommendationInstantiator> => {
		return this._instantiatorPromises[id] || Promise.reject(`getInstantiator could not find instantiator with id: ${id}`);
	};

	public getController = (id: string): Promise<Controllers> => {
		return this._controllerPromises[id] || Promise.reject(`getController could not find controller with id: ${id}`);
	};

	public getControllers = (...controllerIds: string[]): Promise<Controllers[]> => {
		const getControllerPromises: Promise<Controllers>[] = [];
		controllerIds.forEach((id) => getControllerPromises.push(this.getController(id)));
		return Promise.all(getControllerPromises);
	};

	// exposed method used for creating controllers dynamically - calls _createController()
	public createController = async (
		type: keyof typeof ControllerTypes,
		config: ControllerConfigs,
		services?: SnapControllerServices,
		urlConfig?: UrlTranslatorConfig,
		context?: ContextVariables,
		callback?: (value?: Controllers | PromiseLike<Controllers>) => void | Promise<void>
	): Promise<Controllers> => {
		if (typeof this._controllerPromises[config.id] != 'undefined') {
			throw new Error(`Controller with id '${config.id}' is already defined`);
		}

		this._controllerPromises[config.id] = new Promise((resolve) =>
			this._createController(type, config, services, urlConfig, context, async (cntrlr) => {
				if (typeof callback == 'function') await callback(cntrlr);
				resolve(cntrlr);
			})
		);

		return this._controllerPromises[config.id];
	};

	// internal use method that creates controllers without verifying if id is in use first
	private _createController = async (
		type: keyof typeof ControllerTypes,
		config: ControllerConfigs,
		services?: SnapControllerServices,
		urlConfig?: UrlTranslatorConfig,
		context?: ContextVariables,
		callback?: (cntrlr: Controllers) => void | Promise<void>
	): Promise<Controllers> => {
		let importPromise;
		switch (type) {
			case ControllerTypes.autocomplete:
				importPromise = import('./create/createAutocompleteController');
				break;
			case ControllerTypes.finder:
				importPromise = import('./create/createFinderController');
				break;
			case ControllerTypes.recommendation:
				importPromise = import('./create/createRecommendationController');
				break;
			case ControllerTypes.chat:
				importPromise = import('./create/createChatController');
				break;
			case ControllerTypes.search:
			default:
				importPromise = import('./create/createSearchController');
				break;
		}

		// @ts-ignore - we know the config is correct, but complicated typing
		const creationFunc: (config: SnapControllerConfig, services: SnapControllerServices) => Controllers = (await importPromise).default;

		if (!this.controllers[config.id]) {
			window.athos.controller = window.athos.controller || {};
			window.athos.controller[config.id] = this.controllers[config.id] = creationFunc(
				{
					mode: this.mode,
					url: deepmerge(this.config.url || {}, urlConfig || {}),
					controller: config,
					context: deepmerge(this.context || {}, context || {}),
				},
				{
					client: services?.client || this.client,
					store: services?.store,
					urlManager: services?.urlManager,
					eventManager: services?.eventManager,
					profiler: services?.profiler,
					logger: services?.logger,
					tracker: services?.tracker || this.tracker,
					quickviewManager: services?.quickviewManager || (type === ControllerTypes.chat ? this.chatQuickviewManager : this.quickviewManager),
				}
			);
		}

		if (callback) {
			await callback(this.controllers[config.id]);
		}

		return this.controllers[config.id];
	};

	public handlers = {
		attributes: (event: MouseEvent): void => {
			const trackerId = this.tracker.config.id;
			const attributeList = [
				`ss-${trackerId}-cart-add`,
				`ss-${trackerId}-cart-remove`,
				`ss-${trackerId}-cart-clear`,
				`ss-${trackerId}-cart-view`,
				`ss-${trackerId}-intellisuggest`,
				`ss-${trackerId}-intellisuggest-signature`,
				`href`,
			];
			const attributes: { [key: string]: any } = {};
			let levels = 0;

			let elem: HTMLElement | null = null;
			elem = event && (event.target as HTMLElement);

			while (Object.keys(attributes).length == 0 && elem !== null && levels <= MAX_PARENT_LEVELS) {
				if (elem.attributes) {
					Object.values(elem.attributes).forEach((attr: Attr) => {
						const attrName = attr.nodeName;

						if (attributeList.indexOf(attrName) != -1) {
							attributes[attrName] = elem && elem.getAttribute(attrName);
						}
					});
				}

				elem = elem.parentElement;
				levels++;
			}

			if (attributes[`ss-${trackerId}-cart-add`]) {
				// add skus to cart
				const skus = attributes[`ss-${trackerId}-cart-add`].split(',');
				this.tracker.cookies.cart.add(skus);
				this.eventManager.fire('controller/recommendation/update');
			} else if (attributes[`ss-${trackerId}-cart-remove`]) {
				// remove skus from cart
				const skus = attributes[`ss-${trackerId}-cart-remove`].split(',');
				this.tracker.cookies.cart.remove(skus);
				this.eventManager.fire('controller/recommendation/update');
			} else if (`ss-${trackerId}-cart-clear` in attributes) {
				// clear all from cart
				this.tracker.cookies.cart.clear();
				this.eventManager.fire('controller/recommendation/update');
			} else if (`ss-${trackerId}-cart-view` in attributes) {
				// update recs
				this.eventManager.fire('controller/recommendation/update');
			} else if (attributes[`ss-${trackerId}-intellisuggest`] && attributes[`ss-${trackerId}-intellisuggest-signature`]) {
				// product click is deprecated
				this.tracker.track.product.click();
			}
		},
		error: (event: ErrorEvent): void => {
			try {
				const { filename } = event;
				if (
					(filename.includes('snapui.searchspring.io') || filename.includes('snapui.athoscommerce.io')) &&
					filename.endsWith('.js') &&
					this.tracker.track.error
				) {
					const {
						colno,
						lineno,
						error: { stack },
						message,
						timeStamp,
					} = event;
					const href = window.location.href;

					const beaconPayload: TrackErrorEvent = {
						href,
						filename,
						stack,
						message,
						colno,
						lineno,
						errortimestamp: timeStamp,
					};
					this.tracker.track.error(beaconPayload);
				}
			} catch (e) {
				// prevent error metrics from breaking the app
			}
		},
	};

	constructor(config: SnapConfig, services?: SnapServices) {
		window.removeEventListener('error', this.handlers.error);
		window.addEventListener('error', this.handlers.error);
		document.removeEventListener('click', this.handlers.attributes);
		document.addEventListener('click', this.handlers.attributes);

		this.config = config;

		let globalContext: ContextVariables = {};
		try {
			// get global context
			globalContext = getContext([
				'shopper',
				'config',
				'custom',
				'merchandising',
				'siteId',
				'currency',
				'page',
				'backgroundFilters',
				'collection',
				'tags',
				'category',
				'brand',
			]);
		} catch (err) {
			console.error('Snap failed to find global context');
		}

		// merge configs - but only merge plain objects
		this.config = deepmerge(this.config || {}, (globalContext.config as SnapConfig) || {}, {
			isMergeableObject: isPlainObject,
		});

		this.context = deepmerge(this.config.context || {}, globalContext || {}, {
			isMergeableObject: isPlainObject,
		});

		if (!this.config?.client?.globals?.siteId && this.context.siteId) {
			const defaultClientConfig = {
				globals: {
					siteId: this.context.siteId,
				},
			};

			this.config.client = deepmerge(defaultClientConfig, this.config.client || {});
		}

		if ((!services?.client || !services?.tracker) && !this.config?.client?.globals?.siteId) {
			//error msg should change depending if this is a snap templates site or not.
			if (services?.templatesStore) {
				throw new Error(`SnapTemplates: config provided must contain a valid config.siteId value`);
			} else {
				throw new Error(`Snap: config provided must contain a valid config.client.globals.siteId value`);
			}
		}

		// segmented merchandising context -> client globals
		if (this.config.client?.globals && this.context.merchandising?.segments) {
			if (this.config.client.globals?.merchandising) {
				this.config.client.globals.merchandising.segments = deepmerge(
					this.config.client.globals.merchandising.segments,
					this.context.merchandising.segments
				);
			} else {
				this.config.client.globals.merchandising = {
					segments: this.context.merchandising.segments,
				};
			}
		}

		if (services?.templatesStore) {
			this.templates = services.templatesStore;
		}

		try {
			const urlParams = url(window.location.href);
			const branchOverride = urlParams?.params?.query[BRANCH_PARAM] || cookies.get(BRANCH_COOKIE);
			const cookieDomain =
				(typeof window !== 'undefined' && window.location.hostname && '.' + window.location.hostname.replace(/^www\./, '')) || undefined;
			/* app mode priority:
				1. node env
				2. config
				3. override via query param / cookie
			*/

			// node env (bundlers substitute `process.env.NODE_ENV` as a literal - `typeof process` guards would defeat that)
			if (process.env.NODE_ENV && Object.values(AppMode).includes(process.env.NODE_ENV as AppMode)) {
				this.mode = process.env.NODE_ENV as AppMode;
			}

			// config
			if (this.config.mode && Object.values(AppMode).includes(this.config.mode as AppMode)) {
				this.mode = this.config.mode as AppMode;
			}

			// query param / cookie override
			if ((urlParams?.params?.query && 'dev' in urlParams.params.query) || !!cookies.get(DEV_COOKIE)) {
				if (urlParams?.params.query?.dev == 'false' || urlParams?.params.query?.dev == '0') {
					cookies.unset(DEV_COOKIE, cookieDomain);
					this.mode = AppMode.production;
				} else {
					cookies.set(DEV_COOKIE, '1', 'Lax', 0, cookieDomain);
					this.mode = AppMode.development;
				}
			}

			const initiatorPrefix = window?.athos?.managed ? `managed/` : '';

			// client mode uses client config over snap config
			if (this.config.client) {
				this.config.client.config = this.config.client.config || {};
				if (!this.config.client.config.initiator) {
					this.config.client.config.initiator = `athos/${initiatorPrefix}snap/preact/${version}`;
				}
				this.config.client.config.mode = this.config.client.config.mode || this.mode;
			}

			// feature check block
			configureSnapFeatures(this.config);

			this.logger =
				services?.logger ||
				new Logger({
					prefix: `${
						this.config.tracker?.config?.framework == 'snap/templates'
							? 'Snap Preact Templates '
							: this.config.tracker?.config?.framework == 'snap/hybrid'
							? 'Snap Preact Hybrid '
							: 'Snap Preact '
					}`,
					mode: this.mode,
				});

			this.client = services?.client || new Client(this.config.client!.globals as ClientGlobals, this.config.client!.config);

			// create tracker
			let trackerGlobals = this.config.tracker?.globals || (this.config.client!.globals as ClientGlobals);

			if (this.context.currency?.code) {
				trackerGlobals = deepmerge(trackerGlobals || {}, {
					currency: this.context.currency,
				});
			}
			if (this.context.shopper?.cart) {
				trackerGlobals = deepmerge(trackerGlobals || {}, {
					cart: this.context.shopper.cart,
				});
			}

			const trackerConfig = deepmerge(this.config.tracker?.config || {}, {
				framework: `${initiatorPrefix}${this.config.tracker?.config?.framework || 'snap'}/preact`,
				mode: this.mode,
			});
			this.tracker = services?.tracker || new Tracker(trackerGlobals, trackerConfig);

			// log version
			this.logger.imageText({
				url: 'https://snapui.athoscommerce.io/favicon.svg',
				text: `[${version}]`,
				style: `color: ${this.logger.colors.indigo}; font-weight: bold;`,
			});

			// handle branch override
			if (branchOverride && !document.querySelector(`script[${BRANCH_COOKIE}]`)) {
				this.logger.warn(`:: loading branch override ~ '${branchOverride}' ...`);

				// set a cookie with branch
				if (featureFlags.cookies) {
					cookies.set(BRANCH_COOKIE, branchOverride, 'Lax', 3600000, cookieDomain); // 1 hour
				} else {
					this.logger.warn('Cookies are not supported/enabled by this browser, branch overrides will not persist!');
				}

				// get the path and siteId from the current bundle script in case its not the same as the client config
				let path = `https://snapui.athoscommerce.io/${this.config.client?.globals?.siteId}/`;
				const script: HTMLScriptElement | null = document.querySelector(
					'script[src*="//snapui.searchspring.io"], script[src*="//snapui.athoscommerce.io"]'
				);

				if (script) {
					let scriptRoot = script.getAttribute('src')!.match(/\/\/snapui.searchspring.io\/[a-zA-Z0-9]{6}\//);
					if (scriptRoot) {
						path = scriptRoot.toString();
					} else {
						scriptRoot = script.getAttribute('src')!.match(/\/\/snapui.athoscommerce.io\/[a-zA-Z0-9]{6}\//);
						if (scriptRoot) {
							path = scriptRoot.toString();
						}
					}
				}

				// append script with new branch in path
				const branchScript = document.createElement('script');
				const src = `${path}${branchOverride}/bundle.js`;
				branchScript.src = src;
				branchScript.setAttribute(BRANCH_COOKIE, branchOverride);

				new DomTargeter(
					[
						{
							selector: 'body',
							inject: {
								action: 'append', // before, after, append, prepend
								element: () => {
									const branchContainer = document.createElement('div');
									branchContainer.id = 'athos-branch-override';
									return branchContainer;
								},
							},
						},
					],
					async (target: Target, elem: Element) => {
						const props: {
							details?: any;
							error?: any;
						} = {};

						try {
							const getBundleDetails = (await import('./getBundleDetails/getBundleDetails')).getBundleDetails;
							props.details = await getBundleDetails(src);
						} catch (err) {
							props.error = err;
						}

						const BranchOverride = (await import('../components/src/components/Organisms/BranchOverride')).BranchOverride;
						render(
							<BranchOverride
								{...props}
								branch={branchOverride}
								onRemoveClick={() => {
									cookies.unset(BRANCH_COOKIE, cookieDomain);
									const urlState = url(window.location.href);
									delete urlState?.params.query[BRANCH_PARAM];

									const newUrl = urlState?.url();
									if (newUrl && newUrl != window.location.href) {
										window.location.href = newUrl;
									} else {
										window.location.reload();
									}
								}}
							/>,
							elem
						);

						// reset the global athos object
						try {
							delete window.athos;
						} catch (e) {
							window.athos = undefined;
						}

						document.head.appendChild(branchScript);
					}
				);

				// remove snap bundle styles
				document.querySelectorAll(`.${STYLESHEET_CLASSNAME}`).forEach((el) => el.remove());

				// prevent further instantiation of config
				throw 'branch override';
			}
		} catch (e) {
			if (e == 'branch override') {
				throw `${this.logger.emoji.bang} Snap instantiation halted - using branch override.`;
			}

			this.logger.error(e);
		}

		// bind to window global
		window.athos = window.athos || {};
		window.athos.build = window.athos.build || 'modern';
		window.athos.context = this.context;
		if (this.client) window.athos.client = this.client;
		if (services?.templatesStore) window.athos.templates = this.templates;

		this.eventManager = setupEvents();

		if (this.eventManager) {
			window.athos.on = (event: string, ...func: any) => {
				this.eventManager.on(event, ...func);
			};

			window.athos.fire = (event: string, ...func: any) => {
				this.eventManager.fire(event, ...func);
			};
		}

		// autotrack shopper id from the context
		if (this.context?.shopper?.id) {
			this.tracker.track.shopper.login({
				id: this.context.shopper.id,
			});
		}

		// Create the quickview manager. Synchronous and ahead of controller creation below, so it can
		// be passed to every controller as the 'quickview' service. The quickview *components* are
		// still loaded on demand by the targeters.
		if (this.config.quickview) {
			try {
				const { config: quickviewConfig, services: quickviewServices, targeters } = this.config.quickview;

				this.quickviewManager = new QuickviewManager(
					{
						store: quickviewServices?.store,
					},
					quickviewConfig
				);

				targeters?.forEach((target, index) => {
					if (!target.selector) {
						throw new Error(`Quickview target at index ${index} missing selector value (string).`);
					}
					if (!target.component) {
						throw new Error(`Quickview target at index ${index} missing component value (Component).`);
					}

					new DomTargeter([{ ...target }], async (target: Target, elem: Element, originalElem?: Element) => {
						const onTarget = (target as ExtendedTarget).onTarget as OnTarget;
						onTarget && (await onTarget(target, elem, originalElem!));

						try {
							// defer the component chunk until the first open
							await when(() => Boolean(this.quickviewManager?.store.isOpen));

							const Component = await (target as ExtendedTarget).component!();

							setTimeout(() => {
								render(<Component quickviewManager={this.quickviewManager} snap={this} {...(target as ExtendedTarget).props} />, elem);
							});
						} catch (err) {
							this.logger.error(err);
							this.logger.error(COMPONENT_ERROR, target);
						}
					});
				});
			} catch (err) {
				this.logger.error(`Failed to create the Quickview Manager.`, err);
			}
		}

		// Create the chat quickview manager whenever chat controllers are configured — even
		// without a `quickview` config, since chat needs no component target (the productQuery
		// panel renders a QuickviewLayout inline). Settings inherit from the quickview config
		// when one exists so displayFields/imagesField behave consistently across both surfaces.
		if (this.config.controllers?.chat?.length) {
			try {
				this.chatQuickviewManager = new QuickviewManager({}, { ...(this.config.quickview?.config || {}), id: 'chat-quickview' });
			} catch (err) {
				this.logger.error(`Failed to create the chat Quickview Manager.`, err);
			}
		}

		// create controllers
		Object.keys(this.config?.controllers || {}).forEach((type) => {
			switch (type) {
				case 'search': {
					this.config.controllers![type]!.forEach((controller, index) => {
						try {
							if (typeof this._controllerPromises[controller.config.id] != 'undefined') {
								this.logger.error(`Controller with id '${controller.config.id}' is already defined`);
								return;
							}

							const cntrlr = createSearchController(
								{
									mode: this.mode,
									url: deepmerge(this.config.url || {}, controller.url || {}),
									controller: controller.config,
									context: deepmerge(this.context || {}, controller.context || {}),
								},
								{
									client: controller.services?.client || this.client,
									store: controller.services?.store,
									urlManager: controller.services?.urlManager,
									eventManager: controller.services?.eventManager,
									profiler: controller.services?.profiler,
									logger: controller.services?.logger,
									tracker: controller.services?.tracker || this.tracker,
									quickviewManager: controller.services?.quickviewManager || this.quickviewManager,
								}
							);

							window.athos.controller = window.athos.controller || {};
							window.athos.controller[cntrlr.config.id] = this.controllers[cntrlr.config.id] = cntrlr;
							this._controllerPromises[cntrlr.config.id] = new Promise((resolve) => resolve(cntrlr));

							let searchPromise: Promise<void> | null = null;

							const runSearch = async () => {
								if (!searchPromise) {
									// handle custom initial UrlManager state
									if (controller.url?.initial) {
										getInitialUrlState(controller.url.initial, cntrlr.urlManager).go({ history: 'replace' });
									}

									searchPromise = this.controllers[controller.config.id].search();
								}

								return searchPromise;
							};

							const targetFunction = async (target: ExtendedTarget, elem: Element, originalElem: Element) => {
								const targetFunctionPromises: Promise<any>[] = [];
								if (target.renderAfterSearch) {
									targetFunctionPromises.push(runSearch());
								} else {
									targetFunctionPromises.push(Promise.resolve());
									runSearch();
								}

								const onTarget = target.onTarget as OnTarget;
								onTarget && (await onTarget(target, elem, originalElem));

								try {
									targetFunctionPromises.push(target.component!());
									const [_, Component] = await Promise.all(targetFunctionPromises);
									setTimeout(() => {
										renderIntoTarget(<Component controller={this.controllers[controller.config.id]} snap={this} {...target.props} />, target, elem);
									});
								} catch (err) {
									this.logger.error(err);
									this.logger.error(COMPONENT_ERROR, target);
								}
							};

							// keep in sync with SearchController.ts:156 (page may be a string, e.g. page = "404")
							const pageContext = this.context.page;
							const contextPageType = typeof pageContext === 'object' ? pageContext?.type : '';
							const isPlp = ['search', 'category'].includes(contextPageType);

							controller?.targeters?.forEach((target, target_index) => {
								if (!target.selector) {
									throw new Error(`Targets at index ${target_index} missing selector value (string).`);
								}
								if (!target.component) {
									throw new Error(`Targets at index ${target_index} missing component value (Component).`);
								}

								if (target.prefetch === true || (target.prefetch !== false && isPlp)) {
									runSearch();
									target.component();
								}

								cntrlr.createTargeter({ controller: cntrlr, ...target }, async (target: ExtendedTarget, elem: Element, originalElem?: Element) => {
									if (target && target.skeleton && elem) {
										const Skeleton = await target.skeleton!();
										setTimeout(() => {
											renderIntoTarget(<Skeleton />, target, elem);
										});
									}
									await targetFunction(target, elem, originalElem!);
								});
							});
						} catch (err) {
							this.logger.error(`Failed to instantiate ${type} controller at index ${index}.`, err);
						}
					});
					break;
				}
				case 'chat': {
					this.config.controllers![type]!.forEach((controller, index) => {
						if (typeof this._controllerPromises[controller.config.id] != 'undefined') {
							this.logger.error(`Controller with id '${controller.config.id}' is already defined`);
							return;
						}

						this._controllerPromises[controller.config.id] = new Promise(async (resolve) => {
							try {
								// `_initialized` is only set after the awaited init fires, so two chat
								// targeters would otherwise both re-run the init middleware
								let initialized = false;
								const targetFunction = async (target: ExtendedTarget, elem: Element, originalElem: Element) => {
									const onTarget = target.onTarget as OnTarget;
									onTarget && (await onTarget(target, elem, originalElem));

									try {
										const importPromises = [];
										// dynamically import the component
										importPromises.push(target.component!());

										const importResolutions = await Promise.all(importPromises);
										const Component = importResolutions[0];

										setTimeout(() => {
											render(<Component controller={this.controllers[controller.config.id] as ChatController} snap={this} {...target.props} />, elem);
										});
									} catch (err) {
										this.logger.error(err);
										this.logger.error(COMPONENT_ERROR, target);
									}
								};

								if (!controller?.targeters || controller?.targeters.length === 0) {
									const cntrlr = await this._createController(
										ControllerTypes.chat,
										controller.config,
										controller.services,
										controller.url,
										controller.context,
										(cntrlr) => {
											if (cntrlr) resolve(cntrlr);
										}
									);
									if (!cntrlr.initialized) cntrlr.init();
								}

								controller?.targeters?.forEach((target, target_index) => {
									if (!target.selector) {
										throw new Error(`Targets at index ${target_index} missing selector value (string).`);
									}
									if (!target.component) {
										throw new Error(`Targets at index ${target_index} missing component value (Component).`);
									}

									target = applyChatTargetInject(target);

									const targeter = new DomTargeter([{ ...target }], async (target: Target, elem: Element, originalElem?: Element) => {
										const cntrlr = await this._createController(
											ControllerTypes.chat,
											controller.config,
											controller.services,
											controller.url,
											controller.context,
											(cntrlr) => {
												if (cntrlr) resolve(cntrlr);
											}
										);
										if (!initialized) {
											initialized = true;
											if (!cntrlr.initialized) cntrlr.init();
										}
										targetFunction({ controller: cntrlr, ...target }, elem, originalElem!);
										cntrlr.addTargeter(targeter);
									});
								});
							} catch (err) {
								this.logger.error(`Failed to instantiate ${type} controller at index ${index}.`, err);
							}
						});
					});
					break;
				}

				case 'autocomplete': {
					this.config.controllers![type]!.forEach((controller, index) => {
						if (typeof this._controllerPromises[controller.config.id] != 'undefined') {
							this.logger.error(`Controller with id '${controller.config.id}' is already defined`);
							return;
						}

						this._controllerPromises[controller.config.id] = new Promise(async (resolve) => {
							try {
								let bound = false;
								const runBind = () => {
									if (!bound) {
										bound = true;
										setTimeout(() => {
											(this.controllers[controller.config.id] as AutocompleteController).bind();
										});
									}
								};

								const targetFunction = async (target: ExtendedTarget, elem: Element, originalElem: Element) => {
									const onTarget = target.onTarget as OnTarget;
									onTarget && (await onTarget(target, elem, originalElem));

									try {
										const importPromises = [];
										// dynamically import the component
										importPromises.push(target.component!());

										const importResolutions = await Promise.all(importPromises);
										const Component = importResolutions[0];

										setTimeout(() => {
											render(
												<Component
													controller={this.controllers[controller.config.id] as AutocompleteController}
													input={originalElem}
													snap={this}
													{...target.props}
												/>,
												elem
											);
										});
									} catch (err) {
										this.logger.error(err);
										this.logger.error(COMPONENT_ERROR, target);
									}
								};

								if (!controller?.targeters || controller?.targeters.length === 0) {
									await this._createController(
										ControllerTypes.autocomplete,
										controller.config,
										controller.services,
										controller.url,
										controller.context,
										(cntrlr) => {
											if (cntrlr) resolve(cntrlr);
										}
									);

									runBind();
								}

								controller?.targeters?.forEach((target, target_index) => {
									if (!target.selector) {
										throw new Error(`Targets at index ${target_index} missing selector value (string).`);
									}
									if (!target.component) {
										throw new Error(`Targets at index ${target_index} missing component value (Component).`);
									}

									const targeter = new DomTargeter(
										[
											{
												inject: {
													action: 'after', // before, after, append, prepend
													element: () => {
														const acContainer = document.createElement('div');
														acContainer.className = 'ss__autocomplete--target';
														acContainer.addEventListener('click', (e) => {
															e.stopPropagation();
														});
														return acContainer;
													},
												},
												...target,
											},
										],
										async (target: Target, elem: Element, originalElem?: Element) => {
											const cntrlr = await this._createController(
												ControllerTypes.autocomplete,
												controller.config,
												controller.services,
												controller.url,
												controller.context,
												(cntrlr) => {
													if (cntrlr) resolve(cntrlr);
												}
											);
											runBind();
											targetFunction({ controller: cntrlr, ...target }, elem, originalElem!);
											cntrlr.addTargeter(targeter);
										}
									);
								});
							} catch (err) {
								this.logger.error(`Failed to instantiate ${type} controller at index ${index}.`, err);
							}
						});
					});
					break;
				}

				case 'finder': {
					this.config.controllers![type]!.forEach((controller, index) => {
						if (typeof this._controllerPromises[controller.config.id] != 'undefined') {
							this.logger.error(`Controller with id '${controller.config.id}' is already defined`);
							return;
						}

						this._controllerPromises[controller.config.id] = new Promise((resolve) => {
							try {
								let searched = false;
								const runSearch = () => {
									if (!searched) {
										this.controllers[controller.config.id].search();
										searched = true;
									}
								};
								const targetFunction = async (target: ExtendedTarget, elem: Element, originalElem: Element) => {
									const onTarget = target.onTarget as OnTarget;
									onTarget && (await onTarget(target, elem, originalElem));

									try {
										const Component = await target.component!();

										setTimeout(() => {
											render(<Component controller={this.controllers[controller.config.id]} snap={this} {...target.props} />, elem);
										});
									} catch (err) {
										this.logger.error(err);
										this.logger.error(COMPONENT_ERROR, target);
									}
								};

								if (!controller?.targeters || controller?.targeters.length === 0) {
									this._createController(
										ControllerTypes.finder,
										controller.config,
										controller.services,
										controller.url,
										controller.context,
										(cntrlr) => {
											if (cntrlr) resolve(cntrlr);
										}
									);
								}

								controller?.targeters?.forEach((target, target_index) => {
									if (!target.selector) {
										throw new Error(`Targets at index ${target_index} missing selector value (string).`);
									}
									if (!target.component) {
										throw new Error(`Targets at index ${target_index} missing component value (Component).`);
									}
									const targeter = new DomTargeter([{ ...target }], async (target: Target, elem: Element, originalElem?: Element) => {
										const cntrlr = await this._createController(
											ControllerTypes.finder,
											controller.config,
											controller.services,
											controller.url,
											controller.context,
											(cntrlr) => {
												if (cntrlr) resolve(cntrlr);
											}
										);
										runSearch();
										targetFunction({ controller: cntrlr, ...target }, elem, originalElem!);
										cntrlr.addTargeter(targeter);
									});
								});
							} catch (err) {
								this.logger.error(`Failed to instantiate ${type} controller at index ${index}.`, err);
							}
						});
					});
					break;
				}

				case 'recommendation': {
					this.config.controllers![type]!.forEach((controller, index) => {
						if (typeof this._controllerPromises[controller.config.id] != 'undefined') {
							this.logger.error(`Controller with id '${controller.config.id}' is already defined`);
							return;
						}

						this._controllerPromises[controller.config.id] = new Promise((resolve) => {
							try {
								let searched = false;
								const runSearch = () => {
									if (!searched) {
										this.controllers[controller.config.id].search();
										searched = true;
									}
								};
								const targetFunction = async (target: ExtendedTarget, elem: Element, originalElem: Element) => {
									const onTarget = target.onTarget as OnTarget;
									onTarget && (await onTarget(target, elem, originalElem));

									try {
										const Component = await target.component!();

										setTimeout(() => {
											render(<Component controller={this.controllers[controller.config.id]} snap={this} {...target.props} />, elem);
										});
									} catch (err) {
										this.logger.error(err);
										this.logger.error(COMPONENT_ERROR, target);
									}
								};

								if (!controller?.targeters || controller?.targeters.length === 0) {
									this._createController(
										ControllerTypes.recommendation,
										controller.config,
										controller.services,
										controller.url,
										controller.context,
										(cntrlr) => {
											if (cntrlr) resolve(cntrlr);
										}
									);
								}

								controller?.targeters?.forEach((target, target_index) => {
									if (!target.selector) {
										throw new Error(`Targets at index ${target_index} missing selector value (string).`);
									}
									if (!target.component) {
										throw new Error(`Targets at index ${target_index} missing component value (Component).`);
									}
									const targeter = new DomTargeter([{ ...target }], async (target: Target, elem: Element, originalElem?: Element) => {
										const cntrlr = await this._createController(
											ControllerTypes.recommendation,
											controller.config,
											controller.services,
											controller.url,
											controller.context,
											(cntrlr) => {
												if (cntrlr) resolve(cntrlr);
											}
										);
										runSearch();
										targetFunction({ controller: cntrlr, ...target }, elem, originalElem!);
										cntrlr.addTargeter(targeter);
									});
								});
							} catch (err) {
								this.logger.error(`Failed to instantiate ${type} controller at index ${index}.`, err);
							}
						});
					});
					break;
				}
			}
		});

		// create instantiators
		if (this.config?.instantiators?.recommendation) {
			try {
				this._instantiatorPromises.recommendation = import('./Instantiators/RecommendationInstantiator').then(({ RecommendationInstantiator }) => {
					this.config.instantiators!.recommendation!.mode = this.config.instantiators!.recommendation!.mode || this.mode;
					return new RecommendationInstantiator(
						this.config.instantiators!.recommendation!,
						{
							client: this.client,
							tracker: this.tracker,
							logger: this.logger,
							snap: this,
							quickviewManager: this.quickviewManager,
						},
						this.context
					);
				});
			} catch (err) {
				this.logger.error(`Failed to create Recommendations Instantiator.`, err);
			}
		}
	}
}
