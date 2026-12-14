import { JSXComponent } from '../../../components/src';
import { LibraryStore } from './LibraryStore';

describe('LibraryStore', () => {
	it('has expected defaults', () => {
		const store = new LibraryStore();
		expect(store).toBeDefined();
		expect(store.themes).toStrictEqual({});
		expect(store.components).toStrictEqual({
			search: {},
			autocomplete: {},
			recommendation: {
				bundle: {},
				default: {},
				email: {},
			},
			badge: {},
			overlayResult: {},
			badgeImage: {},
			badgePill: {},
			badgeRectangle: {},
			badgeText: {},
			banner: {},
			branchOverride: {},
			breadcrumbs: {},
			button: {},
			calloutBadge: {},
			carousel: {},
			chat: {},
			chatAttachmentContext: {},
			chatButton: {},
			chatComparisonsTray: {},
			chatComposer: {},
			chatHistory: {},
			chatInspirationResultMessage: {},
			chatLoadingIndicator: {},
			chatMessageText: {},
			chatMessageUser: {},
			chatMessages: {},
			chatProductComparisonMessage: {},
			chatQuickview: {},
			chatResult: {},
			chatResultsDisplay: {},
			chatSessionFeedback: {},
			chatSideChat: {},
			chatSuggestedQuestions: {},
			chatTopicDrift: {},
			checkbox: {},
			dropdown: {},
			errorHandler: {},
			facet: {},
			facetGridOptions: {},
			facetHierarchyOptions: {},
			facetListOptions: {},
			facetPaletteOptions: {},
			facetSlider: {},
			facets: {},
			facetsHorizontal: {},
			filter: {},
			filterSummary: {},
			formattedNumber: {},
			gallery: {},
			grid: {},
			icon: {},
			image: {},
			inlineBanner: {},
			layoutSelector: {},
			list: {},
			loadMore: {},
			loadingBar: {},
			modal: {},
			noResults: {},
			overlay: {},
			overlayBadge: {},
			pagination: {},
			paginationInfo: {},
			perPage: {},
			quantityPicker: {},
			price: {},
			productDetail: {},
			productDetailTable: {},
			quickview: {},
			radio: {},
			radioList: {},
			rating: {},
			result: {},
			results: {},
			searchHeader: {},
			searchInput: {},
			select: {},
			sidebar: {},
			skeleton: {},
			slideout: {},
			slideshow: {},
			sortBy: {},
			swatches: {},
			tabSelection: {},
			terms: {},
			termsList: {},
			toolbar: {},
			variantSelection: {},
		});
		expect(store.locales).toStrictEqual({
			currencies: {},
			languages: {},
		});
	});

	it('registers chat library components and resolves them via getComponent', async () => {
		const store = new LibraryStore();

		expect(store.import.component.chat.Chat).toBeDefined();
		expect(store.import.component.chat.ChatButton).toBeDefined();

		const chatButton = await store.import.component.chat.ChatButton();
		expect(chatButton).toBeDefined();
		expect(store.getComponent('chat', 'ChatButton')).toBe(chatButton);
	});

	it('can define custom components and register them when imported', async () => {
		const components = {
			result: {
				Result: async () => ({} as JSXComponent),
			},
			badge: {
				Badge: async () => ({} as JSXComponent),
			},
			dne: {
				Dne: async () => ({} as JSXComponent),
			},
		};
		const store = new LibraryStore({ components });
		expect(store).toBeDefined();

		expect(store.import.component.result['Result']).toBeDefined();
		expect(store.import.component.badge['Badge']).toBeDefined();

		// @ts-ignore - should not be able to register unknown components
		expect(store.import.component.dne?.['Dne']).toBeUndefined();

		expect(store.components.result['Result']).toBeUndefined();
		await store.import.component.result['Result']();
		expect(store.components.result['Result']).toBeDefined();
		//todo get these to work again
		// expect(store.components.result['Result']).toStrictEqual({});

		expect(store.components.badge['Badge']).toBeUndefined();
		await store.import.component.badge['Badge']();
		expect(store.components.badge['Badge']).toBeDefined();
		// expect(store.components.badge['Badge']).toStrictEqual(() => {})
	});

	it('offers the base, pike and denali library themes', async () => {
		const store = new LibraryStore();

		expect(Object.keys(store.import.theme)).toStrictEqual(['base', 'pike', 'denali']);

		expect(store.themes.denali).toBeUndefined();
		const denali = await store.import.theme.denali();
		expect(store.themes.denali).toBe(denali);
		expect(denali.name).toBe('denali');
		expect(denali.type).toBe('templates');
		expect(denali.variables.colors).toStrictEqual({ primary: 'currentColor', secondary: 'currentColor', accent: 'currentColor' });
	});

	it('can import and register library components', async () => {
		const store = new LibraryStore();

		const themes = Object.keys(store.import.theme);
		for (let index = 0; index < themes.length; index++) {
			const theme = themes[index];
			expect(store.import.theme[theme as keyof typeof store.import.theme]).toBeDefined();
			expect(store.themes[theme]).not.toBeDefined();
			await store.import.theme[theme as keyof typeof store.import.theme]();
			expect(store.themes[theme]).toBeDefined();
		}

		const autocompleteComponents = Object.keys(store.import.component.autocomplete);
		for (let index = 0; index < autocompleteComponents.length; index++) {
			const componentName = autocompleteComponents[index] as keyof typeof store.import.component.autocomplete;
			expect(store.import.component.autocomplete[componentName]).toBeDefined();
			expect(store.components.autocomplete[componentName]).not.toBeDefined();
			await store.import.component.autocomplete[componentName]();
			expect(store.components.autocomplete[componentName]).toBeDefined();
		}

		const searchComponents = Object.keys(store.import.component.search);
		for (let index = 0; index < searchComponents.length; index++) {
			const componentName = searchComponents[index];
			expect(store.import.component.search[componentName as keyof typeof store.import.component.search]).toBeDefined();
			expect(store.components.search[componentName]).not.toBeDefined();
			await store.import.component.search[componentName as keyof typeof store.import.component.search]();
			expect(store.components.search[componentName]).toBeDefined();
		}

		// TODO: swiper ES modules not supported in jest
		// const recommendationComponents = Object.keys(store.import.component.recommendation);
		// for (let index = 0; index < recommendationComponents.length; index++) {
		// 	const componentName = recommendationComponents[index];
		// 	expect(store.import.component.recommendation[componentName]).toBeDefined();
		// 	await store.import.component.recommendation[componentName]();
		// 	expect(store.components.recommendation[componentName]).toBeDefined();
		// }

		const badgeComponents = Object.keys(store.import.component.badge);
		for (let index = 0; index < badgeComponents.length; index++) {
			const componentName = badgeComponents[index];
			expect(store.import.component.badge[componentName]).toBeDefined();
			expect(store.components.badge[componentName]).not.toBeDefined();
			await store.import.component.badge[componentName]();
			expect(store.components.badge[componentName]).toBeDefined();
		}

		const resultComponents = Object.keys(store.import.component.result);
		for (let index = 0; index < resultComponents.length; index++) {
			const componentName = resultComponents[index];
			expect(store.import.component.result[componentName]).toBeDefined();
			if (componentName === 'OverlayResult') {
				expect(store.components.overlayResult[componentName]).not.toBeDefined();
			} else {
				expect(store.components.result[componentName]).not.toBeDefined();
			}
			await store.import.component.result[componentName]();
			if (componentName === 'OverlayResult') {
				expect(store.components.overlayResult[componentName]).toBeDefined();
			} else {
				expect(store.components.result[componentName]).toBeDefined();
			}
		}

		const languages = Object.keys(store.import.language);
		for (let index = 0; index < languages.length; index++) {
			const language = languages[index];
			expect(store.import.language[language as keyof typeof store.import.language]).toBeDefined();
			expect(store.locales.languages[language as keyof typeof store.locales.languages]).not.toBeDefined();
			await store.import.language[language as keyof typeof store.import.language]();
			expect(store.locales.languages[language as keyof typeof store.locales.languages]).toBeDefined();
		}

		const currencies = Object.keys(store.import.currency);
		for (let index = 0; index < currencies.length; index++) {
			const currency = currencies[index];
			expect(store.import.currency[currency as keyof typeof store.import.currency]).toBeDefined();
			expect(store.locales.currencies[currency as keyof typeof store.locales.currencies]).not.toBeDefined();
			await store.import.currency[currency as keyof typeof store.import.currency]();
			expect(store.locales.currencies[currency as keyof typeof store.locales.currencies]).toBeDefined();
		}
	});

	// TODO: add preload tests when ES modules are supported in jest
	// it('can preload', async () => {
	// 	const store = new LibraryStore();
	// 	expect(store).toBeDefined();
	// 	await store.preLoad();
	// });
});
