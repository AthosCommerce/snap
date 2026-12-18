import deepmerge from 'deepmerge';
import { mergeControllerConfig } from '../utils/mergeControllerConfig';

import { ErrorType, Product, Banner, MerchandisingContentBanner } from '@athoscommerce/snap-store-mobx';
import { StorageStore } from '@athoscommerce/snap-toolbox';
import { AbstractController } from '../Abstract/AbstractController';
import { getSearchParams } from '../utils/getParams';
import { getLastSearchesParam } from '../utils/getLastSearchesParam';
import { ControllerTypes } from '../types';

import { AutocompleteStore } from '@athoscommerce/snap-store-mobx';
import type {
	AutocompleteControllerConfig,
	AutocompleteAfterSearchObj,
	AfterStoreObj,
	ControllerServices,
	ContextVariables,
	TrackEventOverrides,
} from '../types';
import type { Next } from '@athoscommerce/snap-event-manager';
import type { AutocompleteRequestModel, AutocompleteRequestModelSearchSourceEnum } from '@athoscommerce/snapi-types';
import {
	type Product as BeaconProduct,
	ResultsInner,
	ResultProductType,
	RenderSchemaData,
	ImpressionSchemaData,
	ClickthroughSchemaData,
	AddtocartSchemaData,
	RedirectSchemaData,
	ClickthroughResultsInner,
	ClickthroughBannersInner,
	BannersInner,
} from '@athoscommerce/beacon';
import { CLICK_DUPLICATION_TIMEOUT, isClickWithinProductLink } from '../utils/isClickWithinProductLink';
import { isClickWithinBannerLink } from '../utils/isClickWithinBannerLink';

const INPUT_ATTRIBUTE = 'ss-autocomplete-input';
export const INPUT_DELAY = 200;
const KEY_ENTER = 13;
const KEY_ESCAPE = 27;

const PARAM_FALLBACK_QUERY = 'fallbackQuery';

const defaultConfig: AutocompleteControllerConfig = {
	id: 'autocomplete',
	selector: '',
	action: '',
	globals: {},
	beacon: {
		enabled: true,
	},
	settings: {
		initializeFromUrl: true,
		syncInputs: true,
		serializeForm: false,
		facets: {
			trim: true,
			pinFiltered: true,
		},
		redirects: {
			merchandising: true,
			singleResult: false,
		},
		bind: {
			input: true,
			submit: true,
		},
	},
};

type AutocompleteTrackMethods = {
	banner: {
		click: (e: MouseEvent, merchandisingBanner: MerchandisingContentBanner) => void;
		clickThrough: (e: MouseEvent, merchandisingBanner: MerchandisingContentBanner) => void;
		impression: (merchandisingBanner: MerchandisingContentBanner) => void;
	};
	product: {
		clickThrough: (e: MouseEvent, result: Product | Banner, overrides?: TrackEventOverrides) => void;
		click: (e: MouseEvent, result: Product | Banner, overrides?: TrackEventOverrides) => void;
		impression: (result: Product | Banner, overrides?: TrackEventOverrides) => void;
		addToCart: (results: Product, overrides?: TrackEventOverrides) => void;
	};
	redirect: ({ redirectURL, responseId }: { redirectURL: string; responseId: string }) => void;
};

export class AutocompleteController extends AbstractController {
	public type = ControllerTypes.autocomplete;
	declare store: AutocompleteStore;
	declare config: AutocompleteControllerConfig;
	public storage: StorageStore;

	private events: {
		[responseId: string]: {
			product: {
				[id: string]: {
					inlineBannerClickThrough?: boolean;
					productClickThrough?: boolean;
					impression?: boolean;
					quickviewImpression?: boolean;
				};
			};
			banner: {
				[id: string]: {
					impression?: boolean;
					clickThrough?: boolean;
				};
			};
		};
	} = {};

	constructor(config: AutocompleteControllerConfig, services: ControllerServices, context?: ContextVariables) {
		super(config, services, context);

		// deep merge config with defaults
		this.config = mergeControllerConfig(defaultConfig, this.config);

		// normalize trending config (old method requires only a limit to be set)
		if (this.config.settings?.trending?.limit && typeof this.config.settings?.trending?.enabled === 'undefined') {
			this.config.settings = {
				...this.config.settings,
				trending: {
					enabled: true,
					...this.config.settings.trending,
				},
			};
		}

		// normalize history config (old method requires only a limit to be set)
		if (this.config.settings?.history?.limit && typeof this.config.settings?.history?.enabled === 'undefined') {
			this.config.settings = {
				...this.config.settings,
				history: {
					enabled: true,
					...this.config.settings.history,
				},
			};
		}

		this.store.setConfig(this.config);

		// get current search from url before detaching
		if (this.config.settings!.initializeFromUrl) {
			this.store.state.input = this.urlManager.state.query;

			// reset to force search on focus
			// TODO: make a config setting for this
			this.urlManager.reset().go();
		}

		// persist trending terms in local storage
		this.storage = new StorageStore({
			type: 'session',
			key: `athos-controller-${this.config.id}`,
		});

		// add 'afterSearch' middleware
		this.eventManager.on('afterSearch', async (ac: AutocompleteAfterSearchObj, next: Next): Promise<void | boolean> => {
			await next();

			// cancel search if no input or query doesn't match current urlState
			if (ac.response.search.autocomplete?.query != ac.controller.urlManager.state.query) {
				return false;
			}
		});

		this.eventManager.on('beforeSubmit', async (ac: AfterStoreObj, next: Next): Promise<void | boolean> => {
			await next();

			const loading = (ac.controller as AutocompleteController).store.loading;
			if (loading) return;

			const inputState = (ac.controller as AutocompleteController).store.state.input;
			const redirectURL = (ac.controller as AutocompleteController).store.merchandising?.redirect;
			if (this.config?.settings?.redirects?.merchandising && inputState && redirectURL) {
				this.track.redirect({ redirectURL, responseId: (ac.controller as AutocompleteController).store.merchandising?.responseId });
				window.location.href = redirectURL;
				return false;
			}
			if (this.config?.settings?.redirects?.singleResult) {
				const { results } = (ac.controller as AutocompleteController).store;
				//remove inline banners
				const filteredResults = results.filter((result) => result.type == 'product');
				const singleResultUrl = filteredResults.length === 1 && filteredResults[0].mappings.core?.url;
				if (singleResultUrl) {
					window.location.href = singleResultUrl;
					return false;
				}
			}
		});

		// attach config plugins and event middleware
		this.use(this.config);
	}

	track: AutocompleteTrackMethods = {
		banner: {
			impression: (_banner): void => {
				if (!_banner) {
					this.log.warn('No banner provided to track.banner.impression');
					return;
				}

				const { responseId, uid } = _banner;

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				} else if (this.events?.[responseId]?.banner?.[uid]?.impression) {
					return;
				}

				const banner: BannersInner = { uid };
				const data: ImpressionSchemaData = {
					responseId,
					banners: [banner],
					results: [],
				};
				this.eventManager.fire('track.banner.impression', { controller: this, product: { uid }, trackEvent: data });
				this.config.beacon?.enabled && this.tracker.events.autocomplete.impression({ data, siteId: this.config.globals?.siteId });
				this.events[responseId].banner[uid] = this.events[responseId].banner[uid] || {};
				this.events[responseId].banner[uid].impression = true;
			},
			click: (e: MouseEvent, banner: MerchandisingContentBanner): void => {
				if (!banner) {
					this.log.warn('No banner provided to track.banner.click');
					return;
				}

				const { responseId, uid } = banner;

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				}

				if (isClickWithinBannerLink(e)) {
					if (this.events?.[responseId]?.banner[uid]?.clickThrough) {
						return;
					}
					this.track.banner.clickThrough(e, banner);
					this.events[responseId].banner[uid] = this.events[responseId].banner[uid] || {};
					this.events[responseId].banner[uid].clickThrough = true;
					setTimeout(() => {
						this.events[responseId].banner[uid].clickThrough = false;
					}, CLICK_DUPLICATION_TIMEOUT);
				}
			},
			clickThrough: (e: MouseEvent, { uid, responseId }): void => {
				if (!uid) {
					this.log.warn('No banner uid provided to track.banner.clickThrough');
					return;
				}

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				}

				const banner: ClickthroughBannersInner = { uid };
				const data: ClickthroughSchemaData = {
					responseId,
					banners: [banner],
				};
				this.eventManager.fire('track.banner.clickThrough', { controller: this, event: e, product: { uid }, trackEvent: data });
				this.config.beacon?.enabled && this.tracker.events.autocomplete.clickThrough({ data, siteId: this.config.globals?.siteId });
				this.events[responseId].banner[uid] = this.events[responseId].banner[uid] || {};
				this.events[responseId].banner[uid].clickThrough = true;
				setTimeout(() => {
					this.events[responseId].banner[uid].clickThrough = false;
				}, CLICK_DUPLICATION_TIMEOUT);
			},
		},
		product: {
			clickThrough: (e: MouseEvent, result: Product | Banner, overrides?: TrackEventOverrides): void => {
				if (!result) {
					this.log.warn('No result provided to track.product.clickThrough');
					return;
				}

				const responseId = result.responseId;

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				}

				const type = (['product', 'banner'].includes(result.type) ? result.type : 'product') as ResultProductType;
				const item: ClickthroughResultsInner = {
					type,
					uid: result.id ? '' + result.id : '',
					...(type === 'product'
						? {
								parentId: result.mappings.core?.parentId ? '' + result.mappings.core?.parentId : '',
								sku: result.mappings.core?.sku ? '' + result.mappings.core?.sku : undefined,
						  }
						: {}),
				};

				const data: ClickthroughSchemaData = {
					responseId,
					results: [item],
					...(overrides?.quickView ? { quickView: true } : {}),
				};
				this.eventManager.fire('track.product.clickThrough', { controller: this, event: e, product: result, trackEvent: data });
				this.config.beacon?.enabled && this.tracker.events.autocomplete.clickThrough({ data, siteId: this.config.globals?.siteId });
			},
			click: (e: MouseEvent, result: Product | Banner, overrides?: TrackEventOverrides): void => {
				if (!result) {
					this.log.warn('No result provided to track.product.click');
					return;
				}

				const responseId = result.responseId;

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				}

				if (result.type === 'banner' && isClickWithinBannerLink(e)) {
					if (this.events?.[responseId]?.product[result.id]?.inlineBannerClickThrough) {
						return;
					}
					this.track.product.clickThrough(e, result as Banner, overrides);
					this.events[responseId].product[result.id] = this.events[responseId].product[result.id] || {};
					this.events[responseId].product[result.id].inlineBannerClickThrough = true;
					setTimeout(() => {
						this.events[responseId].product[result.id].inlineBannerClickThrough = false;
					}, CLICK_DUPLICATION_TIMEOUT);
				} else if (isClickWithinProductLink(e, result as Product)) {
					if (this.events?.[responseId]?.product[result.id]?.productClickThrough) {
						return;
					}
					this.track.product.clickThrough(e, result as Product, overrides);
					this.events[responseId].product[result.id] = this.events[responseId].product[result.id] || {};
					this.events[responseId].product[result.id].productClickThrough = true;
					setTimeout(() => {
						this.events[responseId].product[result.id].productClickThrough = false;
					}, CLICK_DUPLICATION_TIMEOUT);
				}
			},
			impression: (result: Product | Banner, overrides?: TrackEventOverrides): void => {
				if (!result) {
					this.log.warn('No result provided to track.product.impression');
					return;
				}

				const responseId = result.responseId;

				// quickview impressions dedup separately so opening the quickview still sends an
				// impression for a product whose grid impression was already tracked (and vice versa)
				const impressionFlag = overrides?.quickView ? 'quickviewImpression' : 'impression';

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				} else if (this.events?.[responseId]?.product[result.id]?.[impressionFlag]) {
					return;
				}

				const type = (['product', 'banner'].includes(result.type) ? result.type : 'product') as ResultProductType;
				const item: ResultsInner = {
					type,
					uid: result.id ? '' + result.id : '',
					...(type === 'product'
						? {
								parentId: result.mappings.core?.parentId ? '' + result.mappings.core?.parentId : '',
								sku: result.mappings.core?.sku ? '' + result.mappings.core?.sku : undefined,
						  }
						: {}),
				};
				const data: ImpressionSchemaData = {
					responseId,
					results: [item],
					banners: [],
					...(overrides?.quickView ? { quickView: true } : {}),
				};
				this.eventManager.fire('track.product.impression', { controller: this, product: result, trackEvent: data });
				this.config.beacon?.enabled && this.tracker.events.autocomplete.impression({ data, siteId: this.config.globals?.siteId });
				this.events[responseId].product[result.id] = this.events[responseId].product[result.id] || {};
				this.events[responseId].product[result.id][impressionFlag] = true;
			},
			addToCart: (result: Product, overrides?: TrackEventOverrides): void => {
				if (!result) {
					this.log.warn('No result provided to track.product.addToCart');
					return;
				}

				const responseId = result.responseId;

				if (!this.events[responseId]) {
					this.log.warn('No responseId found in controller, ensure correct controller is used');
					return;
				}

				const product: BeaconProduct = {
					parentId: result.display.mappings.core?.parentId ? '' + result.display.mappings.core?.parentId : '',
					uid: result.display.mappings.core?.uid || result.display.id,
					sku: result.display.mappings.core?.sku,
					qty: result.quantity || 1,
					price: Number(result.display.mappings.core?.price) || 0,
				};
				const data: AddtocartSchemaData = {
					responseId,
					results: [product],
					...(overrides?.quickView ? { quickView: true } : {}),
				};
				this.eventManager.fire('track.product.addToCart', { controller: this, product: result, trackEvent: data });
				this.config.beacon?.enabled && this.tracker.events.autocomplete.addToCart({ data, siteId: this.config.globals?.siteId });
			},
		},
		redirect: ({ redirectURL, responseId }): void => {
			if (!redirectURL) {
				this.log.warn('No redirectURL provided to track.redirect');
				return;
			}
			const data: RedirectSchemaData = {
				responseId,
				redirect: redirectURL,
			};
			this.eventManager.fire('track.redirect', { controller: this, redirectURL, trackEvent: data });
			this.config.beacon?.enabled && this.tracker.events.autocomplete.redirect({ data, siteId: this.config.globals?.siteId });
		},
	};

	get params(): AutocompleteRequestModel {
		const urlState = this.urlManager.state;
		const params: AutocompleteRequestModel = deepmerge({ ...getSearchParams(urlState) }, this.config.globals || {});

		const { userId, sessionId, pageLoadId, shopperId } = this.tracker.getContext();

		params.tracking = params.tracking || {};

		params.tracking.domain = window.location.href;
		// opt the request out of API tracking when beacon is not enabled
		if (!this.config.beacon?.enabled) {
			params.tracking.beacon = false;
		}

		if (userId) {
			params.tracking.userId = userId;
		}
		if (sessionId) {
			params.tracking.sessionId = sessionId;
		}
		if (pageLoadId) {
			params.tracking!.pageLoadId = pageLoadId;
		}

		if (this.store.state.input) {
			params.search = params.search || {};
			params.search.input = this.store.state.input;
		}

		if (this.store.state.source) {
			params.search = params.search || {};
			params.search.source = this.store.state.source;
		}

		if (!this.config.globals?.personalization?.disabled) {
			const cartItems = this.tracker.cookies.cart.get();
			if (cartItems.length) {
				params.personalization = params.personalization || {};
				params.personalization.cart = cartItems.join(',');
			}

			const lastViewedItems = this.tracker.cookies.viewed.get();
			if (lastViewedItems.length) {
				params.personalization = params.personalization || {};
				params.personalization.lastViewed = lastViewedItems.join(',');
			}

			const lastSearches = getLastSearchesParam(this.tracker.cookies.searched.get(this.config.globals?.siteId));
			if (lastSearches) {
				params.personalization = params.personalization || {};
				params.personalization.lastSearches = lastSearches;
			}

			if (shopperId) {
				params.personalization = params.personalization || {};
				params.personalization.shopper = shopperId;
			}
		}

		return params;
	}

	async setFocused(inputElement?: HTMLInputElement): Promise<void> {
		if (this.store.state.focusedInput !== inputElement) {
			this.store.state.focusedInput = inputElement as HTMLInputElement;
			// fire focusChange event
			try {
				try {
					await this.eventManager.fire('focusChange', {
						controller: this,
					});
				} catch (err: any) {
					if (err?.message == 'cancelled') {
						this.log.warn(`'focusChange' middleware cancelled`);
					} else {
						this.log.error(`error in 'focusChange' middleware`);
						throw err;
					}
				}
			} catch (err) {
				if (err) {
					console.error(err);
				}
			}
		}

		inputElement?.dispatchEvent(new Event('input'));
	}

	reset(): void {
		// reset input values and state
		const inputs = document.querySelectorAll(this.config.selector);
		inputs.forEach((input) => {
			(input as HTMLInputElement).value = '';
		});
		this.store.reset();
	}

	handlers = {
		input: {
			enterKey: async (e: KeyboardEvent): Promise<boolean | undefined> => {
				if (e.keyCode == KEY_ENTER) {
					// bind.submit is read on every submit, not just at bind() - Snap Templates moves submit to the active autocomplete tab at runtime
					if (!this.config.settings?.bind?.submit) {
						return;
					}

					const input = e.target as HTMLInputElement;
					let actionUrl = this.store.services.urlManager;

					e.preventDefault();

					// wait until loading is complete before submission
					while (this.store.loading) {
						await timeout(INPUT_DELAY);
					}

					// set fallbackQuery to the correctedQuery
					if (this.store.search.correctedQuery) {
						actionUrl = actionUrl?.set(PARAM_FALLBACK_QUERY, this.store.search.correctedQuery.string);
					}

					actionUrl = actionUrl?.set('query', input.value);

					// wait for input delay
					await timeout(INPUT_DELAY + 1);

					// re-read after the waits - a tab switch during them may have moved submit to another tab
					if (!this.config.settings?.bind?.submit) {
						return;
					}

					try {
						await this.eventManager.fire('beforeSubmit', {
							controller: this,
							input,
						});
					} catch (err: any) {
						if (err?.message == 'cancelled') {
							this.log.warn(`'beforeSubmit' middleware cancelled`);
							return;
						} else {
							this.log.error(`error in 'beforeSubmit' middleware`);
							console.error(err);
						}
					}

					window.location.href = actionUrl?.href || '';
				}
			},
			escKey: (e: KeyboardEvent): void => {
				if (e.keyCode == KEY_ESCAPE) {
					(e.target as HTMLInputElement).blur();
					this.setFocused();
				}
			},
			focus: (e: FocusEvent): void => {
				e.stopPropagation();

				// timeout to ensure focus happens AFTER click
				setTimeout(() => {
					this.setFocused(e.target as HTMLInputElement);
				});
			},
			formSubmit: async (e: SubmitEvent): Promise<void> => {
				// bind.submit is read on every submit, not just at bind() - Snap Templates moves submit to the active autocomplete tab at runtime
				if (!this.config.settings?.bind?.submit) {
					return;
				}

				const form = e.target as HTMLFormElement;
				const input: HTMLInputElement | null = form.querySelector(`input[${INPUT_ATTRIBUTE}]`);

				e.preventDefault();

				// wait until loading is complete before submission
				while (this.store.loading) {
					await timeout(INPUT_DELAY);
				}

				// set fallbackQuery to the correctedQuery, and never send one left by an earlier submit
				let stagedFallback: HTMLInputElement | undefined;
				if (this.store.search.correctedQuery) {
					stagedFallback = addHiddenFormInput(form, PARAM_FALLBACK_QUERY, this.store.search.correctedQuery.string);
				} else {
					form.querySelector(`input[type="hidden"][name="${PARAM_FALLBACK_QUERY}"]`)?.remove();
				}

				// wait for input delay
				await timeout(INPUT_DELAY + 1);

				// re-read after the waits - a tab switch during them may have moved submit to another tab
				if (!this.config.settings?.bind?.submit) {
					// remove only the fallbackQuery we staged - if a newly-active tab replaced it with its own, ours is
					// already detached and this does nothing, so that tab's correction is left in place
					stagedFallback?.remove();
					return;
				}

				try {
					await this.eventManager.fire('beforeSubmit', {
						controller: this,
						input,
					});
				} catch (err: any) {
					if (err?.message == 'cancelled') {
						this.log.warn(`'beforeSubmit' middleware cancelled`);
						return;
					} else {
						this.log.error(`error in 'beforeSubmit' middleware`);
						console.error(err);
					}
				}

				form.submit();
			},
			formElementChange: (e: Event): void => {
				const input = e.target as HTMLInputElement;
				const form = input?.form;
				const searchInput = form?.querySelector(`input[${INPUT_ATTRIBUTE}]`);

				if (form && searchInput && this.config.settings?.serializeForm) {
					// get other form parameters (except the input)
					const formParameters = getFormParameters(form, function (elem: HTMLInputElement) {
						return elem != searchInput;
					});

					// set parameters as globals
					this.store.setService('urlManager', this.store.services.urlManager.reset().withGlobals(formParameters));
					this.store.reset();

					// rebuild trending terms with new UrlManager settings
					if (this.config.settings?.trending?.enabled && this.config.settings?.trending?.limit && this.config.settings?.trending?.limit > 0) {
						this.searchTrending();
					}
				}
			},
			input: (e: Event) => {
				// return focus on input if it was lost
				if (e.isTrusted && this.store.state.focusedInput !== (e.target as HTMLInputElement)) {
					this.setFocused(e.target as HTMLInputElement);
				}

				const value = (e.target as HTMLInputElement).value;

				// prevent search when value is unchanged or empty
				if (((!this.store.state.input && !value) || this.store.state.input == value) && this.store.loaded) {
					return;
				}

				this.store.state.source = 'input' as AutocompleteRequestModelSearchSourceEnum;
				this.store.state.input = value;

				// remove merch redirect to prevent race condition
				this.store.merchandising.redirect = '';

				if (this.config?.settings?.syncInputs) {
					const inputs = document.querySelectorAll(this.config.selector);
					inputs.forEach((input) => {
						(input as HTMLInputElement).value = value;
					});
				}

				// TODO cancel any current requests?

				clearTimeout(this.handlers.input.timeoutDelay);

				const trendingResultsEnabled =
					this.store.trending?.length && this.config.settings?.trending?.enabled && this.config.settings?.trending?.showResults;
				const historyResultsEnabled =
					this.store.history?.length && this.config.settings?.history?.enabled && this.config.settings?.history?.showResults;

				this.handlers.input.timeoutDelay = setTimeout(() => {
					// reset the URL first - a preview can already be on the next query, which would otherwise look unchanged and never search
					this.urlManager.reset().go();

					if (!value) {
						// there is no input value - reset state of store
						this.store.reset();

						// show results for trending or history (if configured) - trending has priority
						if (trendingResultsEnabled) {
							this.store.trending[0].preview();
						} else if (historyResultsEnabled) {
							this.store.history[0].preview();
						}
					} else {
						// new query in the input - trigger a new search via UrlManager
						this.store.state.locks.terms.unlock();
						this.store.state.locks.facets.unlock();
						this.urlManager.set({ query: this.store.state.input }).go();
					}
				}, INPUT_DELAY);
			},
			timeoutDelay: undefined as undefined | ReturnType<typeof setTimeout>,
		},
		document: {
			click: (e: MouseEvent): void => {
				const inputs = document.querySelectorAll(this.config.selector);
				// if the click is on an input or a form with inputs, stop propagation
				if (
					Array.from(inputs).includes(e.target as Element) ||
					((e.target as Element)?.nodeName == 'FORM' && (e.target as Element).querySelectorAll(this.config.selector).length)
				) {
					e.stopPropagation();
				} else {
					this.setFocused();
				}
			},
		},
	};

	unbind(): void {
		const inputs: NodeListOf<HTMLInputElement> = document.querySelectorAll(`input[${INPUT_ATTRIBUTE}]`);
		inputs?.forEach((input) => {
			input.removeEventListener('input', this.handlers.input.input);
			input.removeEventListener('keydown', this.handlers.input.enterKey);
			input.removeEventListener('keydown', this.handlers.input.escKey);
			input.removeEventListener('focus', this.handlers.input.focus);

			if (input.form) {
				input.form.removeEventListener('submit', this.handlers.input.formSubmit as unknown as EventListener);
				unbindFormParameters(input.form, this.handlers.input.formElementChange);
			}
		});
		document.removeEventListener('click', this.handlers.document.click);
	}

	async bind(): Promise<void> {
		if (!this.initialized) {
			await this.init();
		}

		this.unbind();

		const inputs: NodeListOf<HTMLInputElement> = document.querySelectorAll(this.config.selector);
		inputs.forEach((input) => {
			input.setAttribute('spellcheck', 'false');
			input.setAttribute('autocomplete', 'off');
			input.setAttribute('autocorrect', 'off');
			input.setAttribute('autocapitalize', 'none');

			input.setAttribute(INPUT_ATTRIBUTE, '');

			this.config.settings?.bind?.input && input.addEventListener('input', this.handlers.input.input);

			if (this.config?.settings?.initializeFromUrl && !input.value && this.store.state.input) {
				input.value = this.store.state.input;
			}

			input.addEventListener('focus', this.handlers.input.focus);
			input.addEventListener('keydown', this.handlers.input.escKey);

			const form = input.form;
			let formActionUrl: string | undefined;

			if (this.config.action) {
				// listener is always attached; bind.submit is read inside the handler so Snap Templates can toggle submit per active tab at runtime
				input.addEventListener('keydown', this.handlers.input.enterKey);
				formActionUrl = this.config.action;
			} else if (form) {
				// listener is always attached; bind.submit is read inside the handler so Snap Templates can toggle submit per active tab at runtime
				form.addEventListener('submit', this.handlers.input.formSubmit as unknown as EventListener);
				formActionUrl = form.action || '';

				// serializeForm will include additional form element in our urlManager as globals
				if (this.config.settings?.serializeForm) {
					bindFormParameters(form, this.handlers.input.formElementChange, function (elem: HTMLInputElement) {
						return elem != input;
					});

					const formParameters = getFormParameters(form, function (elem: HTMLInputElement) {
						return elem != input;
					});

					// set parameters as globals
					this.store.setService('urlManager', this.urlManager.reset().withGlobals(formParameters));
				}
			} else if (this.config.settings?.bind?.submit) {
				this.log.warn(
					`Missing form action url! Input element is not inside a <form> and no 'action' URL is configured. Enter key will not submit. Set the 'action' url in the config to enable submission.`,
					input
				);
			}

			// set the root URL on urlManager
			if (formActionUrl) {
				this.store.setService(
					'urlManager',
					this.store.services.urlManager.withConfig((translatorConfig: any) => {
						return {
							...translatorConfig,
							urlRoot: formActionUrl,
						};
					})
				);
			}

			// if the input is currently focused, trigger setFocues which will eventually trigger input - but not if loading
			if (document.activeElement === input && !this.store.loading) {
				this.setFocused(input);
			}
		});

		// get trending terms - this is at the bottom because urlManager changes need to be in place before creating the store
		if (
			this.config.settings?.trending?.enabled &&
			this.config.settings?.trending?.limit &&
			this.config.settings?.trending?.limit > 0 &&
			!this.store.trending?.length
		) {
			this.searchTrending();
		}

		// if we are not preventing via `disableClickOutside` setting
		if (!this.config.settings?.disableClickOutside) {
			document.addEventListener('click', this.handlers.document.click);
		}
	}

	searchTrending = async (options?: { limit?: number }): Promise<void> => {
		let trending;
		const storedTerms = this.storage.get('terms');
		if (storedTerms && !options?.limit) {
			// terms exist in storage, update store
			trending = JSON.parse(storedTerms);
		} else {
			// query for trending terms, save to storage, update store
			const trendingParams = {
				limit: options?.limit || this.config.settings?.trending?.limit || 5,
			};

			const trendingProfile = this.profiler.create({ type: 'event', name: 'trending', context: trendingParams }).start();

			trending = await this.client.trending(trendingParams);

			trendingProfile.stop();
			this.log.profile(trendingProfile);
			if (trending?.trending.queries?.length) {
				this.storage.set('terms', JSON.stringify(trending));
			}
		}

		this.store.updateTrendingTerms(trending);
	};

	search = async (): Promise<void> => {
		try {
			if (!this.initialized) {
				await this.init();
			}

			// if urlManager has no query, there will be no need to get params and no query
			if (!this.urlManager.state.query) {
				return;
			}

			const params = this.params;

			// if params have no query do not search
			if (!params?.search?.query?.string) {
				return;
			}

			this.store.loading = true;
			// clear the redirect URL until proper abort functionality is implemented
			this.store.merchandising.redirect = '';

			try {
				await this.eventManager.fire('beforeSearch', {
					controller: this,
					request: params,
				});
			} catch (err: any) {
				if (err?.message == 'cancelled') {
					this.log.warn(`'beforeSearch' middleware cancelled`);
					return;
				} else {
					this.log.error(`error in 'beforeSearch' middleware`);
					throw err;
				}
			}

			const searchProfile = this.profiler.create({ type: 'event', name: 'search', context: params }).start();

			const { meta, search } = await this.client.autocomplete(params);

			searchProfile.stop();
			this.log.profile(searchProfile);

			const responseId = search.tracking.responseId;
			this.events[responseId] = this.events[responseId] || { product: {}, banner: {} };

			const previousResponseId = this.store.results[0]?.responseId;
			const repeatedSearch = previousResponseId && previousResponseId === responseId;

			if (repeatedSearch) {
				const impressedResultIds = Object.keys(this.events[responseId].product || {}).filter(
					(resultId) => this.events[responseId].product?.[resultId]?.impression
				);
				this.events[responseId] = {
					product: impressedResultIds.reduce<Record<string, { impression: boolean }>>((acc, resultId) => {
						acc[resultId] = { impression: true };
						return acc;
					}, {}),
					banner: this.events[responseId].banner,
				};
			} else {
				this.events[responseId] = { product: {}, banner: {} };
			}

			const afterSearchProfile = this.profiler.create({ type: 'event', name: 'afterSearch', context: params }).start();

			try {
				await this.eventManager.fire('afterSearch', {
					controller: this,
					request: params,
					response: {
						meta,
						search,
					},
				});
			} catch (err: any) {
				if (err?.message == 'cancelled') {
					this.log.warn(`'afterSearch' middleware cancelled`);
					afterSearchProfile.stop();
					return;
				} else {
					this.log.error(`error in 'afterSearch' middleware`);
					throw err;
				}
			}

			afterSearchProfile.stop();
			this.log.profile(afterSearchProfile);

			// update the store
			this.store.update({ meta, search });

			if (!repeatedSearch) {
				const data: RenderSchemaData = { responseId };
				this.config.beacon?.enabled && this.tracker.events.autocomplete.render({ data, siteId: this.config.globals?.siteId });
			}

			const afterStoreProfile = this.profiler.create({ type: 'event', name: 'afterStore', context: params }).start();

			try {
				await this.eventManager.fire('afterStore', {
					controller: this,
					request: params,
					response: {
						meta,
						search,
					},
				});
			} catch (err: any) {
				if (err?.message == 'cancelled') {
					this.log.warn(`'afterStore' middleware cancelled`);
					afterStoreProfile.stop();
					return;
				} else {
					this.log.error(`error in 'afterStore' middleware`);
					throw err;
				}
			}

			afterStoreProfile.stop();
			this.log.profile(afterStoreProfile);
		} catch (err: any) {
			if (err) {
				if (err.err && err.fetchDetails) {
					switch (err.fetchDetails.status) {
						case 429: {
							this.store.error = {
								code: 429,
								type: ErrorType.WARNING,
								message: 'Too many requests try again later',
							};
							break;
						}

						case 500: {
							this.store.error = {
								code: 500,
								type: ErrorType.ERROR,
								message: 'Invalid Search Request or Service Unavailable',
							};
							break;
						}

						default: {
							this.store.error = {
								type: ErrorType.ERROR,
								message: err.err.message,
							};
							break;
						}
					}

					this.log.error(this.store.error);
					this.handleError(err.err, err.fetchDetails);
				} else {
					this.store.error = {
						type: ErrorType.ERROR,
						message: `Something went wrong... - ${err}`,
					};
					this.log.error(err);
					this.handleError(err);
				}
			}
		} finally {
			this.store.loading = false;
		}
	};

	addToCart = async (_products: Product[] | Product, overrides?: TrackEventOverrides): Promise<void> => {
		const products = typeof (_products as Product[])?.slice == 'function' ? (_products as Product[]).slice() : [_products];
		if (!_products || products.length === 0) {
			this.log.warn('No products provided to autocomplete controller.addToCart');
			return;
		}
		(products as Product[]).forEach((product) => {
			this.track.product.addToCart(product, overrides);
		});
		if (products.length > 0) {
			await this.eventManager.fire('addToCart', { controller: this, products });
		}
	};
}

function addHiddenFormInput(form: HTMLFormElement, name: string, value: string): HTMLInputElement {
	const inputElem = document.createElement('input');
	inputElem.type = 'hidden';
	inputElem.name = name;
	inputElem.value = value;

	// remove existing form element if it exists (prevent duplicates)
	form.querySelector(`[type="hidden"][name="${name}"]`)?.remove();

	// append form element
	form.append(inputElem);

	// return the appended element so a caller can later remove exactly the one it staged, even after another
	// submit handler has replaced it with its own input for the same name
	return inputElem;
}

async function timeout(time: number): Promise<void> {
	return new Promise((resolve) => {
		window.setTimeout(resolve, time);
	});
}

// for grabbing other parameters from the form and using them in UrlManager

const INPUT_TYPE_BLOCKLIST = ['file', 'reset', 'submit', 'button', 'image', 'password'];

function getFormParameters(form: HTMLFormElement, filterFn: any): { [formName: string]: string | undefined } {
	const parameters: { [formName: string]: string | undefined } = {};

	if (typeof form == 'object' && form.nodeName == 'FORM') {
		for (let i = form.elements.length - 1; i >= 0; i--) {
			const elem = form.elements[i] as HTMLInputElement;

			if (typeof filterFn == 'function' && !filterFn(elem)) {
				continue;
			}

			if (elem.name && !INPUT_TYPE_BLOCKLIST.includes(elem.type)) {
				if ((elem.type != 'checkbox' && elem.type != 'radio') || elem.checked) {
					parameters[elem.name] = elem.value;
				}
			}
		}
	}

	return parameters;
}

// this picks up changes to the form
function bindFormParameters(form: HTMLFormElement, fn: any, filterFn: any): void {
	if (typeof form == 'object' && form.nodeName == 'FORM') {
		for (let i = form.elements.length - 1; i >= 0; i--) {
			const elem = form.elements[i] as HTMLInputElement;

			if (typeof filterFn == 'function' && !filterFn(elem)) {
				continue;
			}

			if (elem.name && !INPUT_TYPE_BLOCKLIST.includes(elem.type)) {
				elem.addEventListener('change', fn);
			}
		}
	}
}

function unbindFormParameters(form: HTMLFormElement, fn: any): void {
	if (typeof form == 'object' && form.nodeName == 'FORM') {
		for (let i = form.elements.length - 1; i >= 0; i--) {
			const elem = form.elements[i] as HTMLInputElement;

			if (elem.name && !INPUT_TYPE_BLOCKLIST.includes(elem.type)) {
				elem.removeEventListener('change', fn);
			}
		}
	}
}
