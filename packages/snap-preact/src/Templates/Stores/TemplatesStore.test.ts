import { waitFor } from '@testing-library/preact';

import { TemplatesStore, TemplateTarget, resolveCurrencyOverridesTheme, resolveTranslationsOverridesTheme, withCurrencyCode } from './TemplateStore';
import type { SnapTemplatesConfig } from '../SnapTemplates';
import { GLOBAL_THEME_NAME, TargetStore } from './TargetStore';
import { AutocompleteController } from '@athoscommerce/snap-controller';
import { AutocompleteStore } from '@athoscommerce/snap-store-mobx';
import { UrlManager, UrlTranslator, reactLinker } from '@athoscommerce/snap-url-manager';
import { EventManager } from '@athoscommerce/snap-event-manager';
import { Profiler } from '@athoscommerce/snap-profiler';
import { Logger } from '@athoscommerce/snap-logger';
import { Tracker } from '@athoscommerce/snap-tracker';
import { MockClient } from '@athoscommerce/snap-shared';
//todo - these tests sometimes take over 10 seconds to run, currently unclear why.
describe('TemplateStore', () => {
	it('has expected defaults', () => {
		const config: SnapTemplatesConfig = {
			config: {
				platform: 'other',
			},
			theme: {
				extends: 'base',
			},
		};
		const store = new TemplatesStore({ config });
		expect(store).toBeDefined();
		expect(store.loading).toBe(true);
		expect(store.config).toBe(config);
		expect(store.language).toBe('en');
		expect(store.currency).toBe('usd');
		expect(store.window.innerWidth).toBe(global.window.innerWidth);
	});

	it('can define config', () => {
		const config: SnapTemplatesConfig = {
			theme: {
				extends: 'base',
			},
			config: {
				siteId: '8uyt2m',
				currency: 'eur',
				platform: 'other',
				language: 'fr',
			},
		};
		const store = new TemplatesStore({ config });
		expect(store.config).toBe(config);
		expect(store.language).toBe(config.config?.language);
		expect(store.currency).toBe(config.config?.currency);
	});

	it("fallsback if language and currency doesn't exist", () => {
		const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
		const config: SnapTemplatesConfig = {
			theme: {
				extends: 'base',
			},
			config: {
				siteId: '8uyt2m',
				// @ts-ignore - testing invalid values
				currency: 'dne',
				// @ts-ignore - testing invalid values
				language: 'dne',
			},
		};
		const store = new TemplatesStore({ config });
		expect(store.config).toBe(config);
		expect(store.language).toBe('en');
		expect(store.currency).toBe('usd');
		expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('unknown language code "dne"'));
		expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('unknown currency code "dne"'));
		consoleWarn.mockRestore();
	});

	it('supports uppercase language and currency codes by normalizing to lowercase', async () => {
		const config: SnapTemplatesConfig = {
			theme: {
				extends: 'base',
			},
			config: {
				siteId: '8uyt2m',
				currency: 'EUR',
				language: 'FR',
			},
		};
		const store = new TemplatesStore({ config });
		expect(store.language).toBe('fr');
		expect(store.currency).toBe('eur');

		await store.setCurrency('AUD');
		await store.setLanguage('ES');

		expect(store.currency).toBe('aud');
		expect(store.language).toBe('es');
	});

	it('warns and keeps the current currency when setCurrency is given an unknown code', async () => {
		const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
		const config: SnapTemplatesConfig = {
			theme: {
				extends: 'base',
			},
			config: {
				siteId: '8uyt2m',
			},
		};
		const store = new TemplatesStore({ config });

		// @ts-ignore - testing invalid values
		await store.setCurrency('dne');
		// @ts-ignore - testing invalid values
		await store.setLanguage('dne');

		expect(store.currency).toBe('usd');
		expect(store.language).toBe('en');
		expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('unknown currency code "dne"'));
		expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('unknown language code "dne"'));
		consoleWarn.mockRestore();
	});

	it('can change language and currency', async () => {
		const config: SnapTemplatesConfig = {
			theme: {
				extends: 'base',
			},
			config: {
				siteId: '8uyt2m',
				platform: 'other',
			},
		};
		const store = new TemplatesStore({ config });
		expect(store.language).toBe('en');
		expect(store.currency).toBe('usd');

		await store.setLanguage('fr');
		await store.setCurrency('eur');

		expect(store.language).toBe('fr');
		expect(store.currency).toBe('eur');
	});

	it('can change innerWidth', () => {
		const config: SnapTemplatesConfig = {
			theme: {
				extends: 'base',
			},
			config: {
				siteId: '8uyt2m',
				platform: 'other',
			},
		};
		const store = new TemplatesStore({ config });
		expect(store.window.innerWidth).toBe(global.window.innerWidth);

		const width = 1000;
		// @ts-ignore - private method
		store.setInnerWidth(width);

		expect(store.window.innerWidth).toBe(width);
	});

	it('can addTheme', async () => {
		const theme = GLOBAL_THEME_NAME;
		const config: SnapTemplatesConfig = {
			config: {
				platform: 'other',
			},
			theme: {
				extends: 'pike',
			},
		};
		const store = new TemplatesStore({ config });

		// addTheme from config
		const spy = jest.spyOn(store, 'addTheme');
		expect(store.library.import.theme[config.theme.extends]).toBeDefined();
		expect(store.library.themes[config.theme.extends]).toBeUndefined();
		expect(spy).toHaveBeenCalledTimes(0);
		await waitFor(() => expect(store.library.themes[config.theme.extends]).toBeDefined());
		expect(spy).toHaveBeenCalledTimes(1);

		expect(store.themes.local[theme]).toBeDefined();
		expect(store.getThemeStore(theme)).toBe(store.themes.local[theme]);
		const storeTheme = store.getThemeStore(theme);
		expect(storeTheme?.name).toBe(theme);
		// @ts-ignore - private property
		expect(storeTheme.base.name).toBe(config.theme.extends);
		spy.mockClear();

		// addTheme manual call
		const base = await store.library.import.theme.base();
		const customTheme = 'customTheme';

		store.addTheme({
			name: customTheme,
			type: 'local',
			base,
			overrides: {},
			variables: {},
			currency: {},
			language: {},
			languageOverrides: {},
			innerWidth: store.window.innerWidth,
			style: undefined,
		});
		expect(store.themes.local[customTheme]).toBeDefined();
		expect(store.getThemeStore(customTheme)).toBe(store.themes.local[customTheme]);
		const newTheme = store.getThemeStore(customTheme);
		expect(newTheme?.name).toBe(customTheme);
		// @ts-ignore - private property
		expect(newTheme.base.name).toBe('base');
	});

	it('can addTarget', async () => {
		const theme = GLOBAL_THEME_NAME;
		const config: SnapTemplatesConfig = {
			config: {
				platform: 'other',
			},
			theme: {
				extends: 'base',
			},
		};
		const store = new TemplatesStore({ config });
		const type = 'search';
		const target: TemplateTarget = {
			type,
			selector: '.test',
			component: 'Search',
		};
		const targetObject = store.addTarget(target);
		expect(targetObject).toBeDefined();
		// need to expect that targetObject is an instance of TargetStore
		expect(targetObject).toBeInstanceOf(TargetStore);
		// need to expect it has the correct values
		expect(targetObject?.selector).toBe(target.selector);
		expect(targetObject?.component).toBe(target.component);

		expect(store.targets[type][targetObject!.index]).toBeDefined();
		expect(store.getTarget(target.type, targetObject!.index)).toBe(targetObject);
	});
});

describe('resolveCurrencyOverridesTheme', () => {
	const currencies = {
		aed: {
			price: {
				symbol: 'د.إ',
				symbolAfter: true,
			},
		},
		usd: {
			price: {
				showCode: true,
			},
		},
	};

	it('wraps the overrides for the given currency in a theme layer', () => {
		expect(resolveCurrencyOverridesTheme(currencies, 'aed')).toStrictEqual({
			components: {
				price: {
					symbol: 'د.إ',
					symbolAfter: true,
				},
			},
		});
	});

	it('returns only the requested currency', () => {
		expect(resolveCurrencyOverridesTheme(currencies, 'usd')).toStrictEqual({
			components: { price: { showCode: true } },
		});
	});

	it('returns an empty layer for a currency with no overrides', () => {
		expect(resolveCurrencyOverridesTheme(currencies, 'eur')).toStrictEqual({});
	});

	it('returns an empty layer when nothing is configured', () => {
		expect(resolveCurrencyOverridesTheme(undefined, 'aed')).toStrictEqual({});
		expect(resolveCurrencyOverridesTheme({}, 'aed')).toStrictEqual({});
	});

	it('accepts uppercase keys the way config.currency does', () => {
		const uppercase = { AED: { price: { symbol: 'X' } } };

		expect(resolveCurrencyOverridesTheme(uppercase, 'aed')).toStrictEqual({
			components: { price: { symbol: 'X' } },
		});
	});

	it('is not confused by a currency code that is also a component name', () => {
		// codes are three letters, so this only guards against an accidental lookup by component
		expect(resolveCurrencyOverridesTheme({ aed: { price: {} } }, 'aed')).toStrictEqual({
			components: { price: {} },
		});
	});
});

describe('resolveTranslationsOverridesTheme', () => {
	const translations = {
		en: {
			search: {
				toggleSidebarButtonText: {
					value: 'Filter Results',
				},
			},
		},
		fr: {
			search: {
				toggleSidebarButtonText: {
					value: 'Filtrer les résultats',
				},
			},
		},
	};

	it('wraps the overrides for the given language in a theme layer', () => {
		expect(resolveTranslationsOverridesTheme(translations, 'en')).toStrictEqual({
			components: {
				search: {
					lang: {
						toggleSidebarButtonText: {
							value: 'Filter Results',
						},
					},
				},
			},
		});
	});

	it('returns only the requested language', () => {
		expect(resolveTranslationsOverridesTheme(translations, 'fr')).toStrictEqual({
			components: {
				search: {
					lang: {
						toggleSidebarButtonText: {
							value: 'Filtrer les résultats',
						},
					},
				},
			},
		});
	});

	it('returns an empty layer for a language with no overrides', () => {
		expect(resolveTranslationsOverridesTheme(translations, 'es')).toStrictEqual({ components: {} });
	});

	it('returns an empty layer when nothing is configured', () => {
		expect(resolveTranslationsOverridesTheme(undefined, 'en')).toStrictEqual({ components: {} });
		expect(resolveTranslationsOverridesTheme({}, 'en')).toStrictEqual({ components: {} });
	});

	it('accepts uppercase keys the way config.language does', () => {
		const uppercase = { EN: { search: { toggleSidebarButtonText: { value: 'X' } } } };

		expect(resolveTranslationsOverridesTheme(uppercase, 'en')).toStrictEqual({
			components: {
				search: {
					lang: {
						toggleSidebarButtonText: {
							value: 'X',
						},
					},
				},
			},
		});
	});
});

describe('withCurrencyCode', () => {
	it('adds the uppercased ISO code to the price component', () => {
		expect(withCurrencyCode('sek', { components: { price: { symbol: '\u00A0kr' } } })).toStrictEqual({
			components: { price: { symbol: '\u00A0kr', code: 'SEK' } },
		});
	});

	it('adds the code to an empty locale layer', () => {
		expect(withCurrencyCode('usd', {})).toStrictEqual({ components: { price: { code: 'USD' } } });
	});

	it('does not mutate the locale layer it is given', () => {
		const locale = { components: { price: { symbol: '$' } } };
		withCurrencyCode('usd', locale);

		expect(locale).toStrictEqual({ components: { price: { symbol: '$' } } });
	});
});

describe('getTabManager autocomplete submit resolution', () => {
	const globals = { siteId: 'ga9kq2' };

	const createAutocompleteController = (id: string) => {
		const config = { id, selector: `#${id}`, action: '', globals: {}, settings: {} };
		const urlManager = new UrlManager(new UrlTranslator(), reactLinker);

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

	// the shared autocomplete setting turns submit off; the opt-in tab overrides it back on
	const config: SnapTemplatesConfig = {
		config: { platform: 'other', siteId: 'test123' },
		theme: { extends: 'base' },
		autocomplete: {
			targets: [{ inputSelector: '#ac', component: 'AutocompleteFixed' }],
			settings: { bind: { submit: false } },
			tabs: [
				{ id: 'acDefault', siteId: 'abc123', param: 'def', default: true },
				{ id: 'acOptIn', siteId: 'xyz789', param: 'opt', settings: { bind: { submit: true } } },
			],
		},
	};

	it('resolves each tab’s configured submit (per-tab over the shared setting) and restores it on activate', () => {
		const store = new TemplatesStore({ config });
		const controllers = {
			acDefault: createAutocompleteController('acDefault'),
			acOptIn: createAutocompleteController('acOptIn'),
		};

		const tabManager = store.getTabManager('autocomplete', controllers)!;
		expect(tabManager).toBeDefined();

		// shared submit is false, so the default tab is active but does not submit, and the opt-in tab is inactive
		expect(tabManager.active?.id).toBe('acDefault');
		expect(controllers.acDefault.config.settings?.bind?.submit).toBe(false);
		expect(controllers.acOptIn.config.settings?.bind?.submit).toBe(false);

		// the opt-in tab overrode the shared false with true - activating it restores that, leaving the default off
		tabManager.setActive('acOptIn');
		expect(controllers.acOptIn.config.settings?.bind?.submit).toBe(true);
		expect(controllers.acDefault.config.settings?.bind?.submit).toBe(false);
	});
});
