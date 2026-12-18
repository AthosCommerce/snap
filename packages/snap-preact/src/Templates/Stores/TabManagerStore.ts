import { makeObservable, observable, action } from 'mobx';
import type { AbstractController, AutocompleteController, SearchController, TabConfig } from '@athoscommerce/snap-controller';
import { ControllerTypes } from '@athoscommerce/snap-controller';
import { url } from '@athoscommerce/snap-toolbox';
import type { Next } from '@athoscommerce/snap-event-manager';

export const TAB_ID_DEFAULT_PARAM = 'tab';

type RedirectSettings = {
	merchandising?: boolean;
	singleResult?: boolean;
};

type RedirectableConfig = { settings?: { redirects?: RedirectSettings } };

type SubmittableConfig = { settings?: { bind?: { submit?: boolean } } };

// a tab config carrying the configured submit resolved upstream (createSnapConfig munges the live value off
// on non-default tabs, so the configured value is passed in separately for the store to restore)
export type TabManagerTabConfig = TabConfig & { submit?: boolean };

// an autocomplete tab submits unless it - or the shared autocomplete settings it inherits from - set
// bind.submit to false. Shared by the Snap Templates config and this store so the two never disagree on
// what "configured to submit" means for a tab.
export const isAutocompleteTabSubmitEnabled = (
	tabSettings?: { bind?: { submit?: boolean } },
	sharedSettings?: { bind?: { submit?: boolean } }
): boolean => (tabSettings?.bind?.submit ?? sharedSettings?.bind?.submit) !== false;

export type Tab = {
	id: string;
	param: string;
	controller: AbstractController;
	siteId: string;
	prefetch: boolean;
	label?: string;
	// configured redirects, restored whenever the tab becomes active again
	redirects: RedirectSettings;
	// configured submit, restored whenever the tab becomes active again (inactive tabs never submit)
	submit: boolean;
};

// resolves the active tab straight from the url - tab controllers begin searching as soon as they
// are targeted, which happens before any TabManagerStore exists
export function getActiveTabConfig<TabType extends TabConfig>(tabs: TabType[]): TabType | undefined {
	const defaultTab = tabs.filter((tab) => tab.default)[0] || tabs[0];
	const paramValue = url(window.location.href)?.params.query[TAB_ID_DEFAULT_PARAM];

	if (!paramValue) {
		return defaultTab;
	}

	const activeParam = decodeURIComponent(paramValue);
	return tabs.filter((tab) => tab.param == activeParam)[0] || defaultTab;
}

export class TabManagerStore {
	public tabs: Tab[] = [];
	public active: Tab | undefined;
	public param: string;

	constructor(tabConfigs: TabManagerTabConfig[], controllers: AbstractController[]) {
		this.param = TAB_ID_DEFAULT_PARAM;

		const startingTabConfig = tabConfigs.filter((tab) => tab.default)[0] || tabConfigs[0];
		let urlParam: string | undefined;

		tabConfigs.forEach((tabConfig) => {
			const cntrlr = controllers.filter((controller) => controller.id == tabConfig.id)[0];

			if (!cntrlr) {
				return;
			}

			const newTab: Tab = {
				id: tabConfig.id,
				label: tabConfig.label,
				siteId: tabConfig.siteId,
				param: tabConfig.param,
				controller: cntrlr,
				// search-tab only setting - autocomplete has nothing to fetch until the shopper types
				prefetch: 'prefetch' in tabConfig ? tabConfig.prefetch ?? true : true,
				redirects: { ...((cntrlr.config as RedirectableConfig).settings?.redirects || {}) },
				// redirects survive on the controller config, but submit is forced off there for inactive tabs at init
				// (the shared-input guard), so its configured value is resolved upstream and passed in - on when unset
				submit: tabConfig.submit ?? true,
			};

			if (cntrlr.type == ControllerTypes.autocomplete) {
				const autocompleteController = cntrlr as AutocompleteController;

				// hidden form inputs for tab selections
				if (!autocompleteController.config.action) {
					autocompleteController.eventManager.on(
						'beforeSubmit',
						async (context: { controller: AbstractController; input?: HTMLInputElement }, next: Next) => {
							if (context.input?.form) {
								addHiddenFormInput(context.input.form, this.param, this.active?.param || newTab.param);
							}
							await next();
						}
					);
				}
			}

			if (cntrlr.type == ControllerTypes.search) {
				const searchController = cntrlr as SearchController;

				// read the active tab from the url on initial load
				if (!urlParam) {
					urlParam = getTabParamFromUrlState(searchController.urlManager.state[this.param]);
				}

				// functionality for back/forward browser buttons
				searchController.urlManager.subscribe((prev, next) => {
					const nextParam = getTabParamFromUrlState(next?.[this.param]);
					const nextTab = (nextParam && this.getTabByParam(nextParam)) || this.getTab(startingTabConfig.id);

					if (nextTab) {
						this.setActive(nextTab.id, false);
					}
				});
			}

			this.tabs.push(newTab);
		});

		this.active = (urlParam && this.getTabByParam(urlParam)) || this.getTab(startingTabConfig.id) || this.tabs[0];

		makeObservable(this, {
			tabs: observable,
			active: observable,
			setActive: action,
		});

		// the active tab always searches - the rest only when they opt into prefetching
		this.tabs.forEach((tab) => {
			if (tab.id != this.active?.id) {
				this.setRedirects(tab, false);
			}

			this.setSubmit(tab, tab.id == this.active?.id);

			if (tab.prefetch || tab.id == this.active?.id) {
				this.searchTab(tab);
			}
		});
	}

	public setActive = (id: string, updateUrl = true) => {
		const tabToSelect = this.getTab(id);

		if (!tabToSelect || tabToSelect.id === this.active?.id) {
			return;
		}

		const previousTab = this.active;

		this.setRedirects(previousTab, false);
		this.setSubmit(previousTab, false);
		this.active = tabToSelect;
		this.setRedirects(tabToSelect, true);
		this.setSubmit(tabToSelect, true);

		if (tabToSelect.controller.type == ControllerTypes.search) {
			if (updateUrl) {
				// to remove page chain: `.remove('page')` to urlManager.set(...)
				(tabToSelect.controller as SearchController).urlManager.set(this.param, tabToSelect.param).go();
			}

			this.searchTab(tabToSelect);
		}
	};

	// a shared url means an inactive search tab landing on a single result or a merchandising redirect would
	// navigate away from the tab the shopper is viewing; autocomplete redirects only run in beforeSubmit,
	// which an inactive tab never reaches, so the submit gate is the single gate there
	private setRedirects = (tab: Tab | undefined, enabled: boolean) => {
		if (!tab || tab.controller.type == ControllerTypes.autocomplete) {
			return;
		}

		const config = tab.controller.config as RedirectableConfig;
		config.settings = config.settings || {};
		config.settings.redirects = enabled ? { ...tab.redirects } : { merchandising: false, singleResult: false };
	};

	// every autocomplete tab is bound to the same input, so only the active one may handle a submit -
	// otherwise each tab submits, with its own spelling correction as the fallback query
	private setSubmit = (tab: Tab | undefined, enabled: boolean) => {
		if (!tab || tab.controller.type != ControllerTypes.autocomplete) {
			return;
		}

		const config = tab.controller.config as SubmittableConfig;
		config.settings = config.settings || {};
		config.settings.bind = config.settings.bind || {};
		// an inactive tab never submits; an active tab submits only if it was configured to
		config.settings.bind.submit = enabled && tab.submit;
	};

	private searchTab = (tab: Tab) => {
		if (tab.controller.type != ControllerTypes.search) {
			return;
		}

		const searchController = tab.controller as SearchController;

		if (!searchController.store.loading && !searchController.store.loaded) {
			searchController.search();
		}
	};

	public getTab = (id: string) => {
		return this.tabs?.filter((tab) => tab.id == id)[0];
	};

	public getTabByParam = (param: string) => {
		return this.tabs?.filter((tab) => tab.param == param)[0];
	};
}

function addHiddenFormInput(form: HTMLFormElement, name: string, value: string) {
	// match by property rather than an interpolated attribute selector to avoid selector injection
	const existingElem = Array.from(form.querySelectorAll('input[type="hidden"]')).find((elem) => (elem as HTMLInputElement).name === name) as
		| HTMLInputElement
		| undefined;

	if (existingElem) {
		// keep the value current - the active tab can change after the input was first appended
		existingElem.value = value;
		return;
	}

	const inputElem = document.createElement('input');
	inputElem.type = 'hidden';
	inputElem.name = name;
	inputElem.value = value;
	form.append(inputElem);
}

// custom url params always deserialize as arrays when parsed fresh from the url, but can be a
// plain string when read back from an in-session localState set() - handle both shapes
function getTabParamFromUrlState(value: unknown): string | undefined {
	if (Array.isArray(value)) {
		return value[0] as string | undefined;
	}
	return typeof value == 'string' ? value : undefined;
}
