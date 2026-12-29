import { h } from 'preact';
import { render, fireEvent, waitFor } from '@testing-library/preact';
import { Result } from './Result';
import { FALLBACK_IMAGE_URL } from '../../Atoms/Image';
import { ThemeProvider } from '../../../providers';
import userEvent from '@testing-library/user-event';
import { ResultsLayout } from '../../../types';
import { SearchResultStore } from '@athoscommerce/snap-store-mobx';
import { MockData } from '@athoscommerce/snap-shared';

import type { Product } from '@athoscommerce/snap-store-mobx';
import { SearchResponseModelResultVariants } from '@athoscommerce/snapi-types';

const mockData = new MockData();
const searchResponse = mockData.searchMeta();

const mockResults = new SearchResultStore({
	config: { id: 'test' },
	state: { loaded: false },
	data: {
		search: searchResponse.search,
		meta: searchResponse.meta,
	},
});

describe('Result Component', () => {
	beforeEach(() => {
		// IntersectionObserver isn't available in test environment
		const mockIntersectionObserver = jest.fn();
		mockIntersectionObserver.mockReturnValue({
			observe: () => null,
			unobserve: () => null,
			disconnect: () => null,
		});
		window.IntersectionObserver = mockIntersectionObserver;
	});

	it('renders', () => {
		const rendered = render(<Result result={mockResults[0] as Product} />);
		const resultElement = rendered.container.querySelector('.ss__result');
		expect(resultElement).toBeInTheDocument();
	});

	it('renders with "sale" classname when on sale', () => {
		const product = mockResults[0] as Product;
		// force product to NOT be onsale
		product.mappings.core!.price = 1.99;
		product.mappings.core!.msrp = 1.99;

		const rendered = render(<Result result={product} />);
		const resultElement = rendered.container.querySelectorAll('.ss__result');
		expect(resultElement[0]).toBeInTheDocument();
		expect(resultElement[0]).not.toHaveClass('ss__result--sale');

		// force product to be onsale
		product.mappings.core!.price = 0.99;
		product.mappings.core!.msrp = 1.99;
		const reRendered = render(<Result result={product} />);
		const resultSaleElement = reRendered.container.querySelectorAll('.ss__result');
		expect(resultSaleElement[0]).toBeInTheDocument();
		expect(resultSaleElement[0]).toHaveClass('ss__result--sale');
	});

	it('renders image', () => {
		const rendered = render(<Result result={mockResults[0] as Product} />);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image img');
		expect(imageElement).toBeInTheDocument();
	});

	it('renders title', () => {
		const rendered = render(<Result result={mockResults[0] as Product} />);
		const title = rendered.container.querySelector('.ss__result .ss__result__details .ss__result__details__title');
		expect(title?.textContent).toBe(searchResponse.search.results![0].mappings?.core?.name);
	});

	it('renders pricing', () => {
		const rendered = render(<Result result={mockResults[0] as Product} />);
		const priceElement = rendered.container.querySelectorAll('.ss__result .ss__result__details__pricing .ss__price');
		expect(priceElement[0]).toBeInTheDocument();
		expect(priceElement.length).toBe(2);
	});

	it('renders details', () => {
		const args = {
			result: mockResults[0] as Product,
			detailSlot: <div className="details">Add to cart'</div>,
		};
		const rendered = render(<Result {...args} />);
		const detailsElement = rendered.container.querySelector('.ss__result .ss__result__details .details');
		expect(detailsElement).toBeInTheDocument();
		expect(detailsElement).toHaveTextContent('Add to cart');
	});

	it('hides various sections', () => {
		const args = {
			result: mockResults[0] as Product,
			hideBadge: true,
			hideTitle: true,
			hidePricing: true,
		};
		const rendered = render(<Result {...args} />);
		const badgeElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__badge');
		const overlayBadgeElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__overlay-badge');
		const calloutBadgeElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__callout-badge');
		const titleElement = rendered.container.querySelector('.ss__result .ss__result__details .ss__result__wrapper__details__title');
		const priceElement = rendered.container.querySelector('.ss__result .ss__result__details__pricing .ss__price');
		expect(badgeElement).not.toBeInTheDocument();
		expect(overlayBadgeElement).not.toBeInTheDocument();
		expect(calloutBadgeElement).not.toBeInTheDocument();
		expect(titleElement).not.toBeInTheDocument();
		expect(priceElement).not.toBeInTheDocument();
	});

	it('hides image section', () => {
		const args = {
			result: mockResults[0] as Product,
			hideImage: true,
		};
		const rendered = render(<Result {...args} />);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image');
		expect(imageElement).not.toBeInTheDocument();
	});

	it('should display a fallback image', () => {
		mockResults[1].mappings!.core!.imageUrl = '';
		const rendered = render(<Result result={mockResults[1] as Product} />);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image img');
		expect(imageElement).toHaveAttribute('src', FALLBACK_IMAGE_URL);
	});

	it("renders the result's own image by default when there is a matched image", () => {
		const response = JSON.parse(JSON.stringify(searchResponse));
		const core = response.search.results[0].mappings.core;
		core.imageUrl = 'https://example.com/own.jpg';
		core.matchedImageUrl = 'https://example.com/matched.jpg';
		const results = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: { search: response.search, meta: response.meta },
		});

		const rendered = render(<Result result={results[0] as Product} />);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image img');
		expect(imageElement).toHaveAttribute('src', 'https://example.com/own.jpg');
	});

	it('renders the matched image when useMatchedImage is set through the theme', () => {
		const response = JSON.parse(JSON.stringify(searchResponse));
		const core = response.search.results[0].mappings.core;
		core.imageUrl = 'https://example.com/own.jpg';
		core.matchedImageUrl = 'https://example.com/matched.jpg';
		const results = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: { search: response.search, meta: response.meta },
		});

		const rendered = render(
			<ThemeProvider theme={{ components: { result: { useMatchedImage: true } } }}>
				<Result result={results[0] as Product} />
			</ThemeProvider>
		);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image img');
		expect(imageElement).toHaveAttribute('src', 'https://example.com/matched.jpg');
	});

	it('renders the matched image with useMatchedImage when the result has no image of its own', () => {
		const response = JSON.parse(JSON.stringify(searchResponse));
		const core = response.search.results[0].mappings.core;
		delete core.imageUrl;
		core.matchedImageUrl = 'https://example.com/matched.jpg';
		const results = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: { search: response.search, meta: response.meta },
		});

		const rendered = render(<Result result={results[0] as Product} useMatchedImage />);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image img');
		expect(imageElement).toHaveAttribute('src', 'https://example.com/matched.jpg');
	});

	it('renders the matched image with useMatchedImage when the result also has its own image', () => {
		const response = JSON.parse(JSON.stringify(searchResponse));
		const core = response.search.results[0].mappings.core;
		core.imageUrl = 'https://example.com/own.jpg';
		core.matchedImageUrl = 'https://example.com/matched.jpg';
		const results = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: { search: response.search, meta: response.meta },
		});

		const rendered = render(<Result result={results[0] as Product} useMatchedImage />);
		const imageElement = rendered.container.querySelector('.ss__result .ss__result__image-wrapper .ss__image img');
		expect(imageElement).toHaveAttribute('src', 'https://example.com/matched.jpg');
	});

	it("renders the active variant's image instead of the matched image with useMatchedImage", async () => {
		const response = JSON.parse(JSON.stringify(searchResponse));
		const result = response.search.results[0];
		result.mappings.core.imageUrl = 'https://example.com/own.jpg';
		result.mappings.core.matchedImageUrl = 'https://example.com/matched.jpg';
		result.variants = {
			data: [
				{
					mappings: { core: { uid: 'variant-1', available: true, imageUrl: 'https://example.com/variant.jpg' } },
					badges: [],
					options: { color: { value: 'blue' } },
				},
			],
			optionConfig: { color: { id: 123 } },
		};
		const results = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: { search: response.search, meta: response.meta },
		});
		const product = results[0] as Product;

		const rendered = render(<Result result={product} useMatchedImage />);
		const imageSelector = '.ss__result .ss__result__image-wrapper .ss__image img';
		expect(rendered.container.querySelector(imageSelector)).toHaveAttribute('src', 'https://example.com/matched.jpg');

		product.variants!.setActive(product.variants!.data[0]);

		await waitFor(() => {
			expect(rendered.container.querySelector(imageSelector)).toHaveAttribute('src', 'https://example.com/variant.jpg');
		});
	});

	it('renders an image set through the result mask instead of the matched image with useMatchedImage', async () => {
		const response = JSON.parse(JSON.stringify(searchResponse));
		const core = response.search.results[0].mappings.core;
		core.imageUrl = 'https://example.com/own.jpg';
		core.matchedImageUrl = 'https://example.com/matched.jpg';
		const results = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: { search: response.search, meta: response.meta },
		});
		const product = results[0] as Product;

		const rendered = render(<Result result={product} useMatchedImage />);
		const imageSelector = '.ss__result .ss__result__image-wrapper .ss__image img';
		expect(rendered.container.querySelector(imageSelector)).toHaveAttribute('src', 'https://example.com/matched.jpg');

		product.mask.merge({ mappings: { core: { imageUrl: 'https://example.com/mask.jpg' } } });

		await waitFor(() => {
			expect(rendered.container.querySelector(imageSelector)).toHaveAttribute('src', 'https://example.com/mask.jpg');
		});
	});

	it('can change the layout', () => {
		const rendered = render(<Result result={mockResults[1] as Product} layout={ResultsLayout.list} />);
		const Element = rendered.container.querySelector('.ss__result');
		expect(Element).toHaveClass(`ss__result--${ResultsLayout.list}`);
	});

	it('can truncate the title', () => {
		const args = {
			result: mockResults[1] as Product,
			truncateTitle: {
				limit: 3,
				append: '...',
			},
		};
		const rendered = render(<Result {...args} />);
		const Element = rendered.container.querySelector('.ss__result__details__title a');
		expect(Element?.innerHTML.length).toBeLessThanOrEqual(6);
		expect(Element).toHaveTextContent('...');
	});

	it('can set a custom onClick function', async () => {
		const onClickFunc = jest.fn();

		const rendered = render(<Result result={mockResults[1] as Product} onClick={onClickFunc} />);
		const resultElement = rendered.container.querySelector('.ss__result a')!;
		expect(resultElement).toBeInTheDocument();

		await userEvent.click(resultElement);
		expect(onClickFunc).toHaveBeenCalled();
	});

	it('does not render ratings or add to cart buttons by default', () => {
		const rendered = render(<Result result={mockResults[1] as Product} />);

		const resultElement = rendered.container.querySelector('.ss__result');
		const ratingElement = rendered.container.querySelector('.ss__result__rating');
		const addToCartElement = rendered.container.querySelector('.ss__result__button--addToCart');

		expect(resultElement).toBeInTheDocument();
		expect(ratingElement).not.toBeInTheDocument();
		expect(addToCartElement).not.toBeInTheDocument();
	});

	it('can render ratings', () => {
		const rendered = render(<Result result={mockResults[1] as Product} hideRating={false} />);
		const resultElement = rendered.container.querySelector('.ss__result');
		const ratingElement = rendered.container.querySelector('.ss__result__rating');

		expect(resultElement).toBeInTheDocument();
		expect(ratingElement).toBeInTheDocument();
	});

	it('can render addToCart button', async () => {
		jest.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

		try {
			const controller = {
				addToCart: jest.fn(),
			};

			// @ts-ignore
			const rendered = render(<Result controller={controller} result={mockResults[1] as Product} hideAddToCartButton={false} />);

			const resultElement = rendered.container.querySelector('.ss__result');
			const addToCartElement = rendered.container.querySelector('.ss__result__button--addToCart');

			expect(resultElement).toBeInTheDocument();
			expect(addToCartElement).toBeInTheDocument();
			expect(addToCartElement?.innerHTML).toContain('Add To Cart');

			await user.click(addToCartElement!);

			expect(controller.addToCart).toHaveBeenCalledWith([mockResults[1]]);
			expect(addToCartElement?.innerHTML).toContain('Added!');

			// elapse the default addToCartButtonSuccessTimeout (2000ms) to reset the button label
			await jest.advanceTimersByTimeAsync(2000);

			await waitFor(() => expect(addToCartElement?.innerHTML).toContain('Add To Cart'));
		} finally {
			jest.runOnlyPendingTimers();
			jest.useRealTimers();
		}
	});

	it('can render addToCart button with custom text and timeout', async () => {
		jest.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

		try {
			const normalText = 'normal atc';
			const successText = 'success atc';
			const timeout = 3000;
			const controller = {
				addToCart: jest.fn(),
			};

			const rendered = render(
				<Result
					// @ts-ignore
					controller={controller}
					result={mockResults[1] as Product}
					hideAddToCartButton={false}
					addToCartButtonText={normalText}
					addToCartButtonSuccessText={successText}
					addToCartButtonSuccessTimeout={timeout}
				/>
			);

			const resultElement = rendered.container.querySelector('.ss__result');
			const addToCartElement = rendered.container.querySelector('.ss__result__button--addToCart');

			expect(resultElement).toBeInTheDocument();
			expect(addToCartElement).toBeInTheDocument();
			expect(addToCartElement?.innerHTML).toContain(normalText);

			await user.click(addToCartElement!);

			expect(controller.addToCart).toHaveBeenCalledWith([mockResults[1]]);
			expect(addToCartElement?.innerHTML).toContain(successText);

			await jest.advanceTimersByTimeAsync(timeout);

			await waitFor(() => expect(addToCartElement?.innerHTML).toContain(normalText));
		} finally {
			jest.runOnlyPendingTimers();
			jest.useRealTimers();
		}
	});

	it('can pass additional function to call on addToCart button click', async () => {
		const customFunc = jest.fn();

		const controller = {
			addToCart: jest.fn(),
		};

		const rendered = render(
			// @ts-ignore
			<Result onAddToCartClick={customFunc} controller={controller} result={mockResults[1] as Product} hideAddToCartButton={false} />
		);

		const resultElement = rendered.container.querySelector('.ss__result');
		const addToCartElement = rendered.container.querySelector('.ss__result__button--addToCart');

		expect(resultElement).toBeInTheDocument();
		expect(addToCartElement).toBeInTheDocument();

		await userEvent.click(addToCartElement!);

		expect(controller.addToCart).toHaveBeenCalledWith([mockResults[1]]);
		expect(customFunc).toHaveBeenCalledWith(expect.any(Object), mockResults[1]);
	});

	it('renders with classname', () => {
		const className = 'classy';
		const rendered = render(<Result result={mockResults[1] as Product} className={className} />);

		const resultElement = rendered.container.querySelector('.ss__result');
		expect(resultElement).toBeInTheDocument();
		expect(resultElement).toHaveClass(className);
	});

	it('can disable styles', () => {
		const rendered = render(<Result result={mockResults[1] as Product} disableStyles />);

		const resultElement = rendered.container.querySelector('.ss__result');

		expect(resultElement?.classList).toHaveLength(3);
	});

	it('can show variant selections with hideVariantSelections false', () => {
		const mockVariantData: SearchResponseModelResultVariants = {
			data: [
				{
					mappings: {
						core: {
							uid: 'variant1',
							available: true,
							name: 'Blue Variant',
							imageUrl: 'https://example.com/blue.jpg',
						},
					},
					badges: [],
					options: {
						color: {
							value: 'blue',
						},
						size: {
							value: 'large',
						},
					},
				},
				{
					mappings: {
						core: {
							uid: 'variant2',
							available: true,
							name: 'Red Variant',
							imageUrl: 'https://example.com/red.jpg',
						},
					},
					badges: [],
					options: {
						color: {
							value: 'red',
						},
						size: {
							value: 'medium',
						},
					},
				},
			],
			optionConfig: {
				color: {
					id: 123,
				},
				size: {
					id: 456,
				},
			},
		};
		const searchResponseClone = { ...searchResponse };
		const resultWithVariants = searchResponseClone.search.results![0];
		resultWithVariants.variants = mockVariantData;

		const mockResultsWithVariants = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: {
				search: searchResponse.search,
				meta: searchResponse.meta,
			},
		});

		const rendered = render(<Result result={mockResultsWithVariants[0] as Product} hideVariantSelections={false} />);

		const resultElement = rendered.container.querySelector('.ss__result');
		// By default, hideVariantSelections should be undefined, which means variant selections are shown
		const variantSelectionContainer = rendered.container.querySelector('.ss__result__details__variant-selection');
		const variantSelectionElements = rendered.container.querySelectorAll('.ss__result__details__variant-selection .ss__variant-selection');

		expect(resultElement).toBeInTheDocument();
		expect(variantSelectionContainer).toBeInTheDocument();
		expect(variantSelectionElements).toHaveLength(2);
	});

	it('renders variant selections by default', () => {
		const mockVariantData: SearchResponseModelResultVariants = {
			data: [
				{
					mappings: {
						core: {
							uid: 'variant1',
							available: true,
							name: 'Blue Variant',
							imageUrl: 'https://example.com/blue.jpg',
						},
					},
					badges: [],
					options: {
						color: {
							value: 'blue',
						},
						size: {
							value: 'large',
						},
					},
				},
				{
					mappings: {
						core: {
							uid: 'variant2',
							available: true,
							name: 'Red Variant',
							imageUrl: 'https://example.com/red.jpg',
						},
					},
					badges: [],
					options: {
						color: {
							value: 'red',
						},
						size: {
							value: 'medium',
						},
					},
				},
			],
			optionConfig: {
				color: {
					id: 123,
				},
				size: {
					id: 456,
				},
			},
		};
		const searchResponseClone = { ...searchResponse };
		const resultWithVariants = searchResponseClone.search.results![0];
		resultWithVariants.variants = mockVariantData;

		const mockResultsWithVariants = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: {
				search: searchResponse.search,
				meta: searchResponse.meta,
			},
		});

		const rendered = render(<Result result={mockResultsWithVariants[0] as Product} />);
		const resultElement = rendered.container.querySelector('.ss__result');
		// By default, hideVariantSelections should be undefined, which means variant selections are shown
		const variantSelectionContainer = rendered.container.querySelector('.ss__result__details__variant-selection');
		const variantSelectionElements = rendered.container.querySelectorAll('.ss__result__details__variant-selection .ss__variant-selection');

		expect(resultElement).toBeInTheDocument();
		expect(variantSelectionContainer).toBeInTheDocument();
		expect(variantSelectionElements).toHaveLength(2);
	});

	it('hides variant selections when hideVariantSelections is true', () => {
		const mockVariantData: SearchResponseModelResultVariants = {
			data: [
				{
					mappings: {
						core: {
							uid: 'variant1',
							available: true,
							name: 'Blue Variant',
							imageUrl: 'https://example.com/blue.jpg',
						},
					},
					badges: [],
					options: {
						color: {
							value: 'blue',
						},
						size: {
							value: 'large',
						},
					},
				},
				{
					mappings: {
						core: {
							uid: 'variant2',
							available: true,
							name: 'Red Variant',
							imageUrl: 'https://example.com/red.jpg',
						},
					},
					badges: [],
					options: {
						color: {
							value: 'red',
						},
						size: {
							value: 'medium',
						},
					},
				},
			],
			optionConfig: {
				color: {
					id: 123,
				},
				size: {
					id: 456,
				},
			},
		};
		const searchResponseClone = { ...searchResponse };
		const resultWithVariants = searchResponseClone.search.results![0];
		resultWithVariants.variants = mockVariantData;

		const mockResultsWithVariants = new SearchResultStore({
			config: { id: 'test' },
			state: { loaded: false },
			data: {
				search: searchResponse.search,
				meta: searchResponse.meta,
			},
		});

		const rendered = render(<Result result={mockResultsWithVariants[0] as Product} hideVariantSelections={true} />);

		const resultElement = rendered.container.querySelector('.ss__result');
		const variantSelectionDropdownElement = rendered.container.querySelector('.ss__result__details__variant-selection');

		expect(resultElement).toBeInTheDocument();
		// Variant container might still exist but selections should be hidden
		expect(variantSelectionDropdownElement).not.toBeInTheDocument();
	});
});

describe('Result lang works', () => {
	// need to mock `matchMedia` to ensure we are not using "mobile" experience
	beforeAll(() => {
		Object.defineProperty(window, 'matchMedia', {
			writable: true,
			value: jest.fn().mockImplementation((query) => ({
				matches: false, // return false
				media: query,
				onchange: null,
				addListener: jest.fn(), // Deprecated
				removeListener: jest.fn(), // Deprecated
				addEventListener: jest.fn(),
				removeEventListener: jest.fn(),
				dispatchEvent: jest.fn(),
			})),
		});
	});

	const selector = '.ss__result';

	it('immediately available lang options', async () => {
		const langOptions = ['addToCartButtonText'];

		//text attributes/values
		const value = 'custom value';
		const altText = 'custom alt';
		const ariaLabel = 'custom label';
		const ariaValueText = 'custom value text';
		const title = 'custom title';

		const valueMock = jest.fn(() => value);
		const altMock = jest.fn(() => altText);
		const labelMock = jest.fn(() => ariaLabel);
		const valueTextMock = jest.fn(() => ariaValueText);
		const titleMock = jest.fn(() => title);

		const langObjs = [
			{
				value: value,
				attributes: {
					alt: altText,
					'aria-label': ariaLabel,
					'aria-valuetext': ariaValueText,
					title: title,
				},
			},
			{
				value: valueMock,
				attributes: {
					alt: altMock,
					'aria-label': labelMock,
					'aria-valuetext': valueTextMock,
					title: titleMock,
				},
			},
			{
				value: `<div>${value}</div>`,
				attributes: {
					alt: altText,
					'aria-label': ariaLabel,
					'aria-valuetext': ariaValueText,
					title: title,
				},
			},
		];

		langOptions.forEach((option) => {
			langObjs.forEach((langObj) => {
				const lang = {
					[`${option}`]: langObj,
				};
				console.log(lang);
				// @ts-ignore
				const rendered = render(<Result result={mockResults[1] as Product} lang={lang} hideAddToCartButton={false} />);
				rendered.debug();
				const element = rendered.container.querySelector(selector);
				expect(element).toBeInTheDocument();
				const langElem = rendered.container.querySelector(`[ss-lang=${option}]`);

				expect(langElem).toBeInTheDocument();

				if (typeof langObj.value == 'function') {
					expect(langElem?.innerHTML).toBe(value);
					expect(valueMock).toHaveBeenCalledWith({ result: mockResults[1], controller: undefined });
				} else {
					expect(langElem?.innerHTML).toBe(langObj.value);
				}

				expect(langElem).toHaveAttribute('alt', altText);
				expect(langElem).toHaveAttribute('aria-label', ariaLabel);
				expect(langElem).toHaveAttribute('aria-valuetext', ariaValueText);
				expect(langElem).toHaveAttribute('title', title);

				jest.restoreAllMocks();
			});
		});
	});
});
describe('Result theming works', () => {
	it('is themeable with ThemeProvider', () => {
		const globalTheme = {
			components: {
				result: {
					hideTitle: true,
				},
			},
		};
		const rendered = render(
			<ThemeProvider theme={globalTheme}>
				<Result result={mockResults[0] as Product} />
			</ThemeProvider>
		);
		const result = rendered.container.querySelector('.ss__result');
		const title = rendered.container.querySelector('.ss__result__details__title');
		expect(result).toBeInTheDocument();
		expect(title).not.toBeInTheDocument();
	});

	it('is themeable with theme prop', () => {
		const propTheme = {
			components: {
				result: {
					hideTitle: true,
				},
			},
		};
		const rendered = render(<Result result={mockResults[0] as Product} theme={propTheme} />);
		const result = rendered.container.querySelector('.ss__result');
		const title = rendered.container.querySelector('.ss__result__details__title');
		expect(result).toBeInTheDocument();
		expect(title).not.toBeInTheDocument();
	});

	it('is themeable and theme prop overrides ThemeProvider', () => {
		const globalTheme = {
			components: {
				result: {
					hideTitle: true,
					hideBadge: true,
				},
			},
		};
		const propTheme = {
			components: {
				result: {
					hideTitle: false,
				},
			},
		};
		const rendered = render(
			<ThemeProvider theme={globalTheme}>
				<Result result={mockResults[0] as Product} theme={propTheme} />
			</ThemeProvider>
		);

		const badge = rendered.container.querySelector('.ss__badge');
		const result = rendered.container.querySelector('.ss__result');
		const title = rendered.container.querySelector('.ss__result__details__title');
		expect(result).toBeInTheDocument();
		expect(title).toBeInTheDocument();
		expect(badge).not.toBeInTheDocument();
	});
});

describe('Result quickview integration', () => {
	const baseResult: any = {
		id: 'p1',
		attributes: { color: 'red' },
		mappings: { core: { name: 'Widget', url: '/p/widget', imageUrl: '', thumbnailImageUrl: '' } },
		display: { mappings: { core: { name: 'Widget', url: '/p/widget' } } },
	};

	const makeController = () => {
		const set = jest.fn();
		const controller: any = {
			store: { quickview: { isOpen: false, product: undefined, close: jest.fn() } },
			quickview: set,
			quickviewManager: { show: jest.fn() },
		};
		return { controller, set };
	};

	it('does not render the quickview icon by default', () => {
		const { controller } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} />);
		expect(rendered.container.querySelector('.ss__result__quickview')).toBeNull();
	});

	it('renders the quickview eye icon overlayed on the image when hideQuickviewButton is false', () => {
		const { controller } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		const quickview = rendered.container.querySelector('.ss__result__image-wrapper .ss__result__quickview');
		expect(quickview).not.toBeNull();
		expect(quickview!.querySelector('.ss__icon--eye')).not.toBeNull();
	});

	it('calls controller.quickview when the icon is clicked', async () => {
		const { controller, set } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		const icon = rendered.container.querySelector('.ss__result__quickview')!;
		await userEvent.click(icon);
		expect(set).toHaveBeenCalledTimes(1);
		expect(set).toHaveBeenCalledWith(baseResult);
	});

	it('does not mount inline quickview when store quickview targets a different product', () => {
		const otherProduct = { id: 'other', mappings: { core: { name: 'Other' } }, attributes: {} };
		const controller: any = {
			store: { quickview: { isOpen: true, product: otherProduct, close: jest.fn() } },
			quickview: jest.fn(),
		};

		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);

		// New behavior: the wrapper isn't even mounted when this result is not the active quickview.
		expect(rendered.container.querySelector('.ss__quickview')).toBeNull();
	});

	it('does not render a quickview modal inside the result', () => {
		const { controller } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		expect(rendered.container.querySelector('.ss__quickview')).toBeNull();
	});

	it('quickview button has tabindex="0"', () => {
		const { controller } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		const button = rendered.container.querySelector('.ss__result__quickview') as HTMLElement;
		expect(button).not.toBeNull();
		expect(button.getAttribute('tabindex')).toBe('0');
	});

	it('Enter key on quickview button calls controller.quickview with the result', () => {
		const { controller, set } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		const button = rendered.container.querySelector('.ss__result__quickview') as HTMLElement;
		fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' });
		expect(set).toHaveBeenCalledTimes(1);
		expect(set).toHaveBeenCalledWith(baseResult);
	});

	it('Space key on quickview button calls controller.quickview with the result', () => {
		const { controller, set } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		const button = rendered.container.querySelector('.ss__result__quickview') as HTMLElement;
		fireEvent.keyDown(button, { key: ' ', code: 'Space' });
		expect(set).toHaveBeenCalledTimes(1);
		expect(set).toHaveBeenCalledWith(baseResult);
	});

	it('other keys on quickview button do NOT call controller.quickview', () => {
		const { controller, set } = makeController();
		const rendered = render(<Result result={baseResult} controller={controller} hideQuickviewButton={false} />);
		const button = rendered.container.querySelector('.ss__result__quickview') as HTMLElement;
		fireEvent.keyDown(button, { key: 'a', code: 'KeyA' });
		expect(set).not.toHaveBeenCalled();
	});
});
