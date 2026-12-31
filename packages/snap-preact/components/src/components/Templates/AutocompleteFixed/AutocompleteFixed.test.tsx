import 'whatwg-fetch';
import { h } from 'preact';
import { v4 as uuidv4 } from 'uuid';
import { render } from '@testing-library/preact';
import { MockClient } from '@athoscommerce/snap-shared';
import { AutocompleteControllerConfig } from '@athoscommerce/snap-controller';
import { createAutocompleteController } from '../../../../../src/create';
import { waitFor } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { AutocompleteFixed, AutocompleteFixedProps } from './AutocompleteFixed';

// mocks fetch so the beacon client does not make network requests
jest.spyOn(global.window, 'fetch').mockImplementation(() => Promise.resolve({ status: 200, json: () => Promise.resolve({}) } as Response));

describe('AutocompleteFixed Component', () => {
	jest.setTimeout(10000);
	const globals = { siteId: '8uyt2m' };
	let acConfig: AutocompleteControllerConfig;
	let controllerConfigId: string;
	let container: Element;
	const clientConfig = {
		globals: {
			siteId: '8uyt2m',
		},
	};

	const mockClient = new MockClient(globals, {});
	mockClient.mockData.updateConfig({ meta: 'ac.meta' });

	const renderedInputSelector = '.ss__autocomplete-fixed__search-input .ss__search-input__input';

	beforeEach(() => {
		document.body.innerHTML = '<div>' + '  <input type="text" class="athos-ac">' + '<div id="target"></div></div>';
		controllerConfigId = uuidv4().split('-').join('');

		acConfig = {
			id: controllerConfigId,
			selector: 'input.athos-ac',
			settings: {
				trending: {
					limit: 5,
				},
				history: {
					limit: 5,
				},
			},
		};
		container = document.getElementById('target')!;

		mockClient.mockData.updateConfig({ autocomplete: 'default' });
	});

	it('contains an input element on the page', () => {
		const input = document.querySelector('.athos-ac');
		expect(input).toBeInTheDocument();
	});

	it('does not render if input have not been focused', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();

		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
		};
		const rendered = render(<AutocompleteFixed {...args} />);
		const modal = rendered.container.querySelector('.ss__autocomplete-fixed');
		expect(modal).not.toBeInTheDocument();
		const autocompletetemplate = rendered.container.querySelector('.ss__autocomplete');
		expect(autocompletetemplate).not.toBeInTheDocument();
	});

	it('closes when controller loses focus via focusChange event', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();

		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
		};

		const input = document.querySelector('.athos-ac') as HTMLInputElement;
		const rendered = render(<AutocompleteFixed {...args} />, { container });

		// Open the autocomplete by clicking the native input
		await userEvent.click(input!);

		// Confirm the autocomplete modal is now visible
		await waitFor(() => {
			expect(rendered.container.querySelector('.ss__autocomplete-fixed')).toBeInTheDocument();
		});

		// Simulate the controller having a focused input (as it would after bind + focus)
		controller.store.state.focusedInput = input;

		// Simulate focus loss (e.g., outside click calls controller.setFocused() with no arg)
		await controller.setFocused();

		// The autocomplete should close after the focusChange event clears active state
		await waitFor(() => {
			expect(rendered.container.querySelector('.ss__autocomplete-fixed')).not.toBeInTheDocument();
		});
	});

	it('can set titles', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();

		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
			facetsTitle: 'custom facets title',
			contentTitle: 'custom content title',
			layout: ['facets', 'content'],
		};

		const input = document.querySelector('.athos-ac') as HTMLInputElement;

		const rendered = render(<AutocompleteFixed {...args} />, { container });

		await userEvent.click(input!);

		await waitFor(() => {
			const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;
			renderedInput.value = 'dress';
			const Facetstitle = rendered.container.querySelector('.ss__autocomplete__facets-wrapper .ss__autocomplete__title--facets');
			const Contenttitle = rendered.container.querySelector('.ss__autocomplete__content .ss__autocomplete__title--content');

			expect(Facetstitle).toBeInTheDocument();
			expect(Contenttitle).toBeInTheDocument();
			expect(Facetstitle?.textContent).toBe(args.facetsTitle);
			expect(Contenttitle?.textContent).toBe(args.contentTitle);
		});
	});

	it('can change layout', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();
		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
			layout: ['content', ['button.see-more']],
		};

		const input = document.querySelector('.athos-ac') as HTMLInputElement;

		const rendered = render(<AutocompleteFixed {...args} />, { container });

		await userEvent.click(input!);

		await waitFor(() => {
			const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;
			renderedInput.value = 'dress';

			const content = rendered.container.querySelector('.ss__autocomplete__content');
			const seemore = rendered.container.querySelector('.ss__autocomplete__row .ss__autocomplete__button--see-more');
			const c1 = rendered.container.querySelector('.ss__autocomplete__column--c1');
			const terms = rendered.container.querySelector('.ss__autocomplete__terms-wrapper');
			const facets = rendered.container.querySelector('.ss__autocomplete__facets-wrapper');
			const c2 = rendered.container.querySelector('.ss__autocomplete__column--c2');

			expect(content).toBeInTheDocument();
			expect(seemore).toBeInTheDocument();
			expect(c1).not.toBeInTheDocument();
			expect(terms).not.toBeInTheDocument();
			expect(facets).not.toBeInTheDocument();
			expect(c2).not.toBeInTheDocument();

			const results = rendered.container.querySelectorAll('.ss__autocomplete__content__results .ss__result');
			expect(results.length).toBeGreaterThan(0);
		});
	});

	it('auto adds banners with no layout', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();
		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
		};

		//note this test assumes there is a banner available on that term.. which at this time there is
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'ac.banners' });

		const input = document.querySelector('.athos-ac') as HTMLInputElement;

		const rendered = render(<AutocompleteFixed {...args} />, { container });

		await userEvent.click(input!);

		await waitFor(() => {
			const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;
			renderedInput.value = 'dress';
			const bannerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--banner');
			const headerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--header');
			const footerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--footer');

			expect(bannerBanner).toBeInTheDocument();
			expect(headerBanner).toBeInTheDocument();
			expect(footerBanner).toBeInTheDocument();
		});
	});

	it('auto adds banners with custom layout', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();
		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
			layout: ['c1', 'c2', 'c3'],
		};

		//note this test assumes there is a banner available on that term.. which at this time there is
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'ac.banners' });

		const input = document.querySelector('.athos-ac') as HTMLInputElement;

		const rendered = render(<AutocompleteFixed {...args} />, { container });

		await userEvent.click(input!);

		await waitFor(() => {
			const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;
			renderedInput.value = 'dress';
			const leftBanner = rendered.container.querySelector('.ss__autocomplete__facets .ss__banner--left');
			const bannerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--banner');
			const headerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--header');
			const footerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--footer');

			expect(leftBanner).toBeInTheDocument();
			expect(bannerBanner).toBeInTheDocument();
			expect(headerBanner).toBeInTheDocument();
			expect(footerBanner).toBeInTheDocument();
		});
	});

	it('can exclude auto banners', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();
		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
			excludeBanners: true,
		};

		//note this test assumes there is a banner available on that term.. which at this time there is
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'ac.banners' });

		const input = document.querySelector('.athos-ac') as HTMLInputElement;

		const rendered = render(<AutocompleteFixed {...args} />, { container });

		await userEvent.click(input!);

		await waitFor(() => {
			const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;
			renderedInput.value = 'dress';
			const leftBanner = rendered.container.querySelector('.ss__autocomplete__facets .ss__banner--left');
			const bannerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--banner');
			const headerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--header');
			const footerBanner = rendered.container.querySelector('.ss__autocomplete__content .ss__banner--footer');

			expect(leftBanner).not.toBeInTheDocument();
			expect(bannerBanner).not.toBeInTheDocument();
			expect(headerBanner).not.toBeInTheDocument();
			expect(footerBanner).not.toBeInTheDocument();
		});
	});

	it('can manually add back banners auto banners', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();
		const args: AutocompleteFixedProps = {
			controller,
			input: controller.config.selector,
			excludeBanners: true,
			layout: ['c4', 'c1', 'c2', 'c3'],
			column4: {
				width: 'auto',
				layout: ['banner.banner', 'banner.footer', 'banner.header', 'banner.left'],
			},
		};

		//note this test assumes there is a banner available on that term.. which at this time there is
		(controller.client as MockClient).mockData.updateConfig({ autocomplete: 'ac.banners' });

		const input = document.querySelector('.athos-ac') as HTMLInputElement;

		const rendered = render(<AutocompleteFixed {...args} />, { container });

		await userEvent.click(input!);

		await waitFor(() => {
			const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;
			renderedInput.value = 'dress';
			const leftBanner = rendered.container.querySelector('.ss__autocomplete__column--c4 .ss__banner--left');
			const bannerBanner = rendered.container.querySelector('.ss__autocomplete__column--c4 .ss__banner--banner');
			const headerBanner = rendered.container.querySelector('.ss__autocomplete__column--c4 .ss__banner--header');
			const footerBanner = rendered.container.querySelector('.ss__autocomplete__column--c4 .ss__banner--footer');

			expect(leftBanner).toBeInTheDocument();
			expect(bannerBanner).toBeInTheDocument();
			expect(headerBanner).toBeInTheDocument();
			expect(footerBanner).toBeInTheDocument();
		});
	});

	describe('search input placement', () => {
		const inLayoutArgs: Partial<AutocompleteFixedProps> = {
			layout: [['c1', 'c3']],
			column1: { width: '300px', layout: [['searchInput'], ['termsList']] },
		};
		const inLayoutInputSelector = `.ss__autocomplete .ss__autocomplete__column--c1 .ss__autocomplete__search-input-wrapper ${renderedInputSelector}`;

		it('renders the search input above the layout when the layout has no "searchInput" module', async () => {
			const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
			await controller.bind();

			const args: AutocompleteFixedProps = {
				controller,
				input: controller.config.selector,
			};

			const input = document.querySelector('.athos-ac') as HTMLInputElement;
			const rendered = render(<AutocompleteFixed {...args} />, { container });

			await userEvent.click(input!);

			await waitFor(() => {
				const inner = rendered.container.querySelector('.ss__autocomplete-fixed__inner');
				const renderedInput = document.querySelector(renderedInputSelector) as HTMLInputElement;

				expect(inner?.firstElementChild).toHaveClass('ss__autocomplete-fixed__search-input');
				expect(inner?.firstElementChild?.contains(renderedInput)).toBe(true);
				expect(rendered.container.querySelector('.ss__autocomplete__search-input-wrapper')).not.toBeInTheDocument();

				// the rendered input was focused and bound to the controller
				expect(controller.store.state.focusedInput).toBe(renderedInput);
			});
		});

		it('renders the search input inside the layout at the "searchInput" module and binds it', async () => {
			const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
			await controller.bind();

			const args: AutocompleteFixedProps = {
				controller,
				input: controller.config.selector,
				...inLayoutArgs,
			};

			const input = document.querySelector('.athos-ac') as HTMLInputElement;
			const rendered = render(<AutocompleteFixed {...args} />, { container });

			await userEvent.click(input!);

			let renderedInput: HTMLInputElement;
			await waitFor(() => {
				const inner = rendered.container.querySelector('.ss__autocomplete-fixed__inner');
				renderedInput = rendered.container.querySelector(inLayoutInputSelector) as HTMLInputElement;

				expect(renderedInput).toBeInTheDocument();

				// nothing renders above the layout
				expect(inner?.firstElementChild).toHaveClass('ss__autocomplete-fixed__inner__layout-wrapper');
				expect(rendered.container.querySelectorAll('.ss__search-input').length).toBe(1);

				// the rendered input was focused and bound to the controller
				expect(controller.store.state.focusedInput).toBe(renderedInput);
			});

			renderedInput!.value = 'dress';
			renderedInput!.dispatchEvent(new Event('input', { bubbles: true }));

			await waitFor(() => {
				const results = rendered.container.querySelectorAll('.ss__autocomplete__column--c3 .ss__autocomplete__content__results .ss__result');
				expect(results.length).toBeGreaterThan(0);
			});

			// the input survived the content change without being remounted or losing its binding
			expect(rendered.container.querySelector(inLayoutInputSelector)).toBe(renderedInput!);
			expect(controller.store.state.focusedInput).toBe(renderedInput!);
		});

		it('does not render the search input when renderInput is false, even with a "searchInput" module in the layout', async () => {
			const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
			await controller.bind();

			const args: AutocompleteFixedProps = {
				controller,
				input: controller.config.selector,
				...inLayoutArgs,
				renderInput: false,
			};

			const input = document.querySelector('.athos-ac') as HTMLInputElement;
			const rendered = render(<AutocompleteFixed {...args} />, { container });

			await userEvent.click(input!);

			await waitFor(() => {
				expect(rendered.container.querySelector('.ss__autocomplete-fixed')).toBeInTheDocument();
			});

			expect(rendered.container.querySelector('.ss__search-input')).not.toBeInTheDocument();
			expect(rendered.container.querySelector('.ss__autocomplete__search-input-wrapper')).not.toBeInTheDocument();
		});
	});

	it('adds ssAutocompleteOpen to body while open and removes it on outside click and unmount', async () => {
		document.body.className = 'siteClass';
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();

		const input = document.querySelector('.athos-ac') as HTMLInputElement;
		const rendered = render(<AutocompleteFixed controller={controller} input={controller.config.selector} />, { container });
		expect(document.body.className).toBe('siteClass');

		await userEvent.click(input);
		await waitFor(() => {
			expect(rendered.container.querySelector('.ss__autocomplete-fixed')).toBeInTheDocument();
			expect(document.body.className).toBe('siteClass ssAutocompleteOpen');
		});

		// the fixed modal's overlay lets clicks through to the page; the controller's document click closes it
		await userEvent.click(document.body);
		await waitFor(() => {
			expect(rendered.container.querySelector('.ss__autocomplete-fixed')).not.toBeInTheDocument();
			expect(document.body.className).toBe('siteClass');
		});

		await userEvent.click(input);
		await waitFor(() => expect(document.body.className).toBe('siteClass ssAutocompleteOpen'));

		rendered.unmount();
		expect(document.body.className).toBe('siteClass');
		document.body.className = '';
	});
});
