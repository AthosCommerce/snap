import { h } from 'preact';
import { RecommendationStore, RecommendationStoreConfig } from '@athoscommerce/snap-store-mobx';
import { UrlManager, QueryStringTranslator, reactLinker } from '@athoscommerce/snap-url-manager';
import { Tracker } from '@athoscommerce/snap-tracker';
import { EventManager } from '@athoscommerce/snap-event-manager';
import { Profiler } from '@athoscommerce/snap-profiler';
import { Logger } from '@athoscommerce/snap-logger';
import { Client } from '@athoscommerce/snap-client';
import { RecommendationController } from '@athoscommerce/snap-controller';
import { RecommendationBundle } from '../../../../src/components/Templates/RecommendationBundle';
import { mount } from 'cypress/react';
import { ThemeProvider } from '../../../../src/providers';
import { Result } from '../../../../src/components/Molecules/Result';
import meta from '../../fixtures/meta.json';
import json from '../../fixtures/results-bundle.json';
import profile from '../../fixtures/profile-bundle.json';
import { observer } from 'mobx-react-lite';

const globals = { siteId: 'atkzs2' };

const recommendConfig: RecommendationStoreConfig = {
	id: 'search',
	tag: 'bundley',
	globals: {
		products: ['C-AD-W1-1869P'],
	},
};

const urlManager = new UrlManager(new QueryStringTranslator(), reactLinker);
const services = {
	urlManager,
};

const theme = {
	components: {
		recommendationBundle: {
			carousel: {
				prevButton: 'Global Theme Prev',
				nextButton: 'Global Theme Next',
			},
		},
	},
};

let controller: RecommendationController;

describe('RecommendationBundle Component', () => {
	beforeEach(() => {
		cy.intercept('POST', '*recommend*', json);
		cy.intercept('GET', '*profile*', profile);
		cy.intercept('GET', '*meta*', meta);
	});

	beforeEach(async () => {
		const client = new Client(globals, {});

		controller = new RecommendationController(recommendConfig, {
			client: client,
			store: new RecommendationStore(recommendConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals, { mode: 'development' }),
		});

		await controller.search();
	});

	it('renders with controller', () => {
		mount(<RecommendationBundle controller={controller} onAddToCart={cy.stub().as('onAddToCart')} />);
		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__carousel__prev').should('exist');
		cy.get('.ss__carousel__next').should('exist');
		cy.get('.ss__recommendation-bundle .ss__result').should('have.length', 5);
		cy.get('.ss__recommendation-bundle__wrapper__selector--seed').should('exist');
	});

	it('renders with results', () => {
		const results = controller.store.results.reverse();
		mount(<RecommendationBundle controller={controller} results={results} onAddToCart={cy.stub().as('onAddToCart')} />);
		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__carousel__prev').should('exist');
		cy.get('.ss__carousel__next').should('exist');
		cy.get('.ss__recommendation-bundle .ss__result').should('have.length', 5);
		cy.get('.ss__recommendation-bundle__wrapper__selector--seed').should('exist');
		cy.get('.ss__recommendation-bundle .ss__result:first .ss__result__details__title a').should(
			'have.text',
			results.filter((r) => r.bundleSeed).pop()!.mappings.core?.name
		);
	});

	it('ensure the limit is correct, when the seed is hidden', () => {
		const carouselProps = {
			enabled: false,
		};
		mount(
			<RecommendationBundle controller={controller} hideSeed={true} carousel={carouselProps} limit={3} onAddToCart={cy.stub().as('onAddToCart')} />
		);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed').should('not.exist');
		cy.get('.ss__recommendation-bundle .ss__result').should('have.length', 3);
	});

	it('can use onAddToCart prop', () => {
		mount(<RecommendationBundle controller={controller} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('@onAddToCart').should('not.be.called');

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__cta').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__cta__subtotal__title').should('exist').should('have.text', 'Subtotal for 4 items');
		cy.get('.ss__recommendation-bundle__wrapper__cta__button')
			.should('exist')
			.click()
			.then(() => {
				cy.get('@onAddToCart').should('be.calledWith', Cypress.sinon.match.any, [
					controller.store.results[0],
					controller.store.results[1],
					controller.store.results[2],
					controller.store.results[3],
				]);
			});
	});

	it('can use ctaButtonText prop', () => {
		const text = 'some custom button';
		mount(<RecommendationBundle controller={controller} ctaButtonText={text} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('@onAddToCart').should('not.be.called');

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__cta').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__cta__button')
			.should('exist')
			.should('have.text', text)
			.click()
			.then(() => {
				cy.get('@onAddToCart').should('be.calledWith', Cypress.sinon.match.any, [
					controller.store.results[0],
					controller.store.results[1],
					controller.store.results[2],
					controller.store.results[3],
				]);
			});
	});

	it('can use title & description prop', () => {
		const title = 'some custom title';
		const description = 'some custom description';
		mount(<RecommendationBundle controller={controller} title={title} description={description} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__title').should('exist').should('have.text', title);
		cy.get('.ss__recommendation-bundle__description').should('exist').should('have.text', description);
	});

	it('can use vertical prop', () => {
		mount(<RecommendationBundle controller={controller} vertical={true} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper--vertical').should('exist');

		mount(<RecommendationBundle controller={controller} vertical={false} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper--vertical').should('not.exist');
	});

	it('can use custom resultComponent', () => {
		const ResultSlot = (props: any) => {
			return (
				<div className="findMe">
					<div
						className={`ss__bundle-selector ${props.seed ? 'ss__bundle-selector--seed' : ''} ${
							props.selected ? 'ss__bundle-selector--selected' : ''
						}`}
					>
						<div style={props.seed ? { border: '1px solid gray' } : {}} className="ss__bundle-selector__result-wrapper">
							<Result result={props.result} />
						</div>
					</div>
				</div>
			);
		};

		mount(<RecommendationBundle controller={controller} resultComponent={<ResultSlot />} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .findMe .ss__result').should('have.length', 5);
		cy.get('.ss__recommendation-bundle .findMe .ss__result .ss__result__details__title a').should('satisfy', ($el: JQuery<HTMLElement>) => {
			return Array.from($el).map((titleElem: any, idx) => {
				return titleElem.innerHTML == controller.store.results[idx].mappings.core?.name;
			});
		});
	});

	it('can use custom ctaSlot', () => {
		const CtaSlot = observer((props: any) => {
			return (
				<div className="findMe">
					<div className="selectedItems">{props.cartStore.items.length}</div>
					<div className="bundlePrice">{props.cartStore.price}</div>
					<div className="strikePrice">{props.cartStore.msrp}</div>

					<div className="ctaButton" onClick={(e: any) => props.onAddToCart(e)}>
						custom button here
					</div>
				</div>
			);
		});

		const ResultSlot = observer(({ result }: any) => {
			const { selections } = result.variants;

			return (
				<div className="standardSelections">
					{selections.map((selection: any) => {
						return (
							<div>
								<div className="collapsible-content__inner ss__facet-options">
									<StandardSelection selection={selection} result={result} />
								</div>
							</div>
						);
					})}
				</div>
			);
		});

		const ResultComponent = observer((props: any) => {
			return <Result result={props.result} detailSlot={<ResultSlot result={props.result} />} className={props.result.mappings.core?.sku} />;
		});

		const StandardSelection = observer((props: any) => {
			const { selection } = props;
			return selection.values.length ? (
				<div className="ss__standardSelection">
					<div>
						{selection.values.map((val: any) => {
							const selected = selection.selected == val.value;
							return (
								<div
									className={`
											selection-value 
											${selected ? 'selected' : ''} 
											${val.available ? '' : 'unavailable'}
										`}
									onClick={() => selection.select(val.value)}
								>
									{val.label}
								</div>
							);
						})}
					</div>
				</div>
			) : null;
		});

		mount(
			<RecommendationBundle
				controller={controller}
				ctaSlot={<CtaSlot />}
				resultComponent={<ResultComponent />}
				onAddToCart={cy.stub().as('onAddToCart')}
			/>
		);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .findMe').should('exist');
		cy.get('.ss__recommendation-bundle .standardSelections').should('exist');

		cy.get('.ss__recommendation-bundle .findMe .bundlePrice').should('exist').should('have.text', '306.98');
		cy.get('.ss__recommendation-bundle .findMe .strikePrice').should('exist').should('have.text', '311.98');
		cy.get('.ss__recommendation-bundle .findMe .selectedItems').should('exist').should('have.text', '4');

		cy.get('.ctaButton')
			.should('exist')
			.click()
			.then(() => {
				cy.get('@onAddToCart').should('be.calledWith', Cypress.sinon.match.any, [
					controller.store.results[0],
					controller.store.results[1],
					controller.store.results[2],
					controller.store.results[3],
				]);
			});

		//lets change the color and make sure the cta updates with that new variant data
		cy.get('.ss__result.1610037-FDK-XX-28 .selection-value')
			.contains('Mirage')
			.last()
			.should('exist')
			.click({ force: true })
			.then(() => {
				cy.get('.ss__recommendation-bundle .findMe .bundlePrice').should('exist').should('have.text', '318.98');
				cy.get('.ss__recommendation-bundle .findMe .strikePrice').should('exist').should('have.text', '323.98');
				cy.get('.ss__recommendation-bundle .findMe .selectedItems').should('exist').should('have.text', '4');
			});

		//lets remove this product from the bundle and see the cta values update
		// at the 1280px config viewport the 1200 breakpoint applies (slidesPerView 4), and the seed renders outside
		// the carousel, so 3 slides are visible and the last one is the 4th result. Asserted explicitly so a layout
		// change fails here rather than silently shifting the subtotals below.
		cy.get('.swiper-last-visible-slide .ss__result').should('have.class', '1291014-PCH-XX-S');

		// removing it drops its selected variant (Black/S) - 68.00, and it has no variant msrp so msrp falls back to price
		cy.get('.swiper-last-visible-slide .ss__recommendation-bundle__wrapper__selector__result-wrapper__checkbox')
			.click({ force: true })
			.then(() => {
				cy.get('.ss__recommendation-bundle .findMe .strikePrice').should('exist').should('have.text', '255.98');
				cy.get('.ss__recommendation-bundle .findMe .selectedItems').should('exist').should('have.text', '3');
				cy.get('.ss__recommendation-bundle .findMe .bundlePrice').should('exist').should('have.text', '250.98');
			});
	});

	// it('can use set preselectedCount', () => {
	// 	const count = 2;
	// 	mount(<RecommendationBundle controller={controller} preselectedCount={count} onAddToCart={cy.stub().as('onAddToCart')} />);

	// 	cy.get('.ss__recommendation-bundle').should('exist');
	// 	// cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--selected').should("exist");
	// 	cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--selected').its('length').should('eq', 4);
	// });

	it('renders checkboxes by default', () => {
		mount(<RecommendationBundle controller={controller} lazyRender={{ enabled: false }} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector__result-wrapper__checkbox').should('exist');

		cy.get('.ss__recommendation-bundle__wrapper__cta__subtotal__title').should('have.text', 'Subtotal for 4 items');

		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector__result-wrapper__checkbox')
			.should('exist')
			.first()
			.click()
			.then(() => {
				cy.get('.ss__recommendation-bundle__wrapper__cta__subtotal__title').should('have.text', 'Subtotal for 3 items');
			});
	});

	it('can hide checkboxes with hideCheckboxes', () => {
		mount(<RecommendationBundle controller={controller} hideCheckboxes={true} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector__result-wrapper__checkbox').should('not.exist');
	});

	it('can hide the seed with hideSeed when seed is both in/out of the carousel', () => {
		const carouselProps = {
			seedInCarousel: true,
		};
		mount(<RecommendationBundle controller={controller} hideSeed={true} carousel={carouselProps} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed').should('not.exist');

		const carouselProps2 = {
			seedInCarousel: false,
		};
		mount(<RecommendationBundle controller={controller} hideSeed={true} carousel={carouselProps2} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed').should('not.exist');
	});

	it('can render with carousel disabled', () => {
		const carouselProps = {
			enabled: false,
		};
		mount(<RecommendationBundle controller={controller} carousel={carouselProps} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector').should('have.length', 5);
	});

	it('can hide the seed with hideSeed when carousel is disabled', () => {
		const carouselProps = {
			enabled: false,
		};
		mount(<RecommendationBundle controller={controller} hideSeed={true} carousel={carouselProps} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed').should('not.exist');

		cy.get('.ss__recommendation-bundle__wrapper').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector').should('have.length', controller.store.results.length - 1);
		cy.get('.ss__recommendation-bundle__wrapper__selector').should('have.length', 4);
	});

	it('can put the seed in the carousel', () => {
		const carouselProps = {
			seedInCarousel: true,
		};
		mount(<RecommendationBundle controller={controller} carousel={carouselProps} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper--seed-in-carousel .ss__recommendation-bundle__wrapper__carousel .ss__recommendation-bundle__wrapper__selector--seed'
		).should('exist');

		const carouselProps2 = {
			seedInCarousel: false,
		};
		mount(<RecommendationBundle controller={controller} carousel={carouselProps2} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__carousel .ss__recommendation-bundle__wrapper__selector--seed').should(
			'not.exist'
		);
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper--seed-in-carousel .ss__recommendation-bundle__wrapper__carousel .ss__recommendation-bundle__wrapper__selector--seed'
		).should('not.exist');
	});

	it('can set the seed badge text', () => {
		const seedText = 'this is the seed';

		mount(<RecommendationBundle controller={controller} seedText={seedText} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed .ss__recommendation-bundle__wrapper__selector__result-wrapper__seed-badge'
		)
			.should('exist')
			.should('have.text', seedText);
	});

	it('can hide the seed badge text', () => {
		const seedText = 'this is the seed';
		const lang = {
			seedText: {
				value: 'langy seed text',
			},
		};

		mount(
			<RecommendationBundle hideSeedText={true} lang={lang} controller={controller} seedText={seedText} onAddToCart={cy.stub().as('onAddToCart')} />
		);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed .ss__recommendation-bundle__wrapper__selector__result-wrapper__seed-badge'
		)
			.should('exist')
			.should('not.have.text', seedText)
			.should('not.have.text', lang.seedText.value);
	});

	it('can set seed icon only', () => {
		// can set seed icon only with seed not in carousel
		mount(<RecommendationBundle controller={controller} separatorIconSeedOnly={true} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector__icon').should('have.length', 1);
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed .ss__recommendation-bundle__wrapper__selector__icon'
		).should('exist');

		// can set seed icon only with seed in carousel
		mount(
			<RecommendationBundle
				controller={controller}
				carousel={{ seedInCarousel: true }}
				separatorIconSeedOnly={true}
				onAddToCart={cy.stub().as('onAddToCart')}
			/>
		);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector__icon').should('have.length', 1);
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__selector--seed .ss__recommendation-bundle__wrapper__selector__icon'
		).should('exist');

		//can set seed icon only false with seed not in carousel
		mount(<RecommendationBundle controller={controller} separatorIconSeedOnly={false} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector__icon').should('have.length', 5);

		//can set seed icon only false with seed in carousel
		mount(
			<RecommendationBundle
				controller={controller}
				carousel={{ seedInCarousel: true }}
				separatorIconSeedOnly={false}
				onAddToCart={cy.stub().as('onAddToCart')}
			/>
		);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector__icon').should('have.length', 5);
	});

	it('can set custom separator icons', () => {
		mount(
			<RecommendationBundle controller={controller} separatorIcon={'cog'} separatorIconSeedOnly={false} onAddToCart={cy.stub().as('onAddToCart')} />
		);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle__wrapper__selector__icon.ss__icon--cog').should('have.length', 5);
	});

	it('can set ctaInline prop', () => {
		mount(<RecommendationBundle controller={controller} ctaInline={true} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper .ss__recommendation-bundle__wrapper__cta').should('exist');

		mount(<RecommendationBundle controller={controller} ctaInline={false} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper .ss__recommendation-bundle__wrapper__cta').should('not.exist');
		cy.get('.ss__recommendation-bundle .ss__recommendation-bundle__wrapper__cta').should('exist');
	});

	it('can set CTAicon', () => {
		//has default icon
		mount(<RecommendationBundle controller={controller} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper .ss__recommendation-bundle__wrapper__cta .ss__recommendation-bundle__wrapper__cta__icon'
		).should('exist');

		mount(<RecommendationBundle controller={controller} ctaIcon={'cog'} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper .ss__recommendation-bundle__wrapper__cta .ss__recommendation-bundle__wrapper__cta__icon'
		)
			.should('exist')
			.should('have.class', 'ss__icon--cog');

		mount(<RecommendationBundle controller={controller} ctaIcon={false} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get(
			'.ss__recommendation-bundle .ss__recommendation-bundle__wrapper .ss__recommendation-bundle__wrapper__cta .ss__recommendation-bundle__wrapper__cta__icon'
		).should('not.exist');
	});

	it('can disable styling', () => {
		mount(<RecommendationBundle controller={controller} onAddToCart={cy.stub().as('onAddToCart')} disableStyles />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle').should('satisfy', ($el) => {
			const classList = Array.from($el[0].classList);
			return classList.length == 1;
		});
	});

	it('renders with classname', () => {
		const className = 'classy';

		mount(<RecommendationBundle controller={controller} onAddToCart={cy.stub().as('onAddToCart')} className={className} />);

		cy.get('.ss__recommendation-bundle').should('exist');
		cy.get('.ss__recommendation-bundle').should('have.class', className);
	});

	it('is themeable with ThemeProvider', () => {
		mount(
			<ThemeProvider theme={theme}>
				<RecommendationBundle controller={controller} onAddToCart={cy.stub().as('onAddToCart')} />
			</ThemeProvider>
		);
		cy.get('.ss__recommendation-bundle').should('exist');
		const prev = cy.get('.ss__carousel__prev');
		prev.should('exist');
		prev.should('have.text', theme.components.recommendationBundle.carousel.prevButton);

		const next = cy.get('.ss__carousel__next');
		next.should('exist');
		next.should('have.text', theme.components.recommendationBundle.carousel.nextButton);
	});

	it('is themeable with theme prop', () => {
		mount(<RecommendationBundle theme={theme} controller={controller} onAddToCart={cy.stub().as('onAddToCart')} />);

		cy.get('.ss__recommendation-bundle').should('exist');

		const prev = cy.get('.ss__carousel__prev');
		prev.should('exist');
		prev.should('have.text', theme.components.recommendationBundle.carousel.prevButton);

		const next = cy.get('.ss__carousel__next');
		next.should('exist');
		next.should('have.text', theme.components.recommendationBundle.carousel.nextButton);
	});

	it('is themeable with theme prop overrides ThemeProvider', () => {
		const themeOverride = {
			components: {
				recommendationBundle: {
					carousel: {
						prevButton: 'Prev Button Yo',
						nextButton: 'Next Button Yo',
					},
				},
			},
		};

		mount(
			<ThemeProvider theme={theme}>
				<RecommendationBundle controller={controller} theme={themeOverride} onAddToCart={cy.stub().as('onAddToCart')} />
			</ThemeProvider>
		);

		cy.get('.ss__recommendation-bundle').should('exist');

		const prev = cy.get('.ss__carousel__prev');
		prev.should('exist');
		prev.should('have.text', themeOverride.components.recommendationBundle.carousel.prevButton);
		prev.should('not.have.text', theme.components.recommendationBundle.carousel.prevButton);

		const next = cy.get('.ss__carousel__next');
		next.should('exist');
		next.should('have.text', themeOverride.components.recommendationBundle.carousel.nextButton);
		next.should('not.have.text', theme.components.recommendationBundle.carousel.nextButton);
	});

	it('breakpoints override theme prop', () => {
		// Change the viewport to 1200px.
		cy.viewport(1200, 750);

		const ThemeDetailSlot = () => {
			return <div className="theme-detail-slot">theme details...</div>;
		};

		const BreakPointDetailSlot = () => {
			return <div className="breakpoint-detail-slot">breakpoint details...</div>;
		};

		const componentTheme = {
			components: {
				result: {
					detailSlot: [<ThemeDetailSlot />],
				},
			},
		};

		const customBreakpoints = {
			0: {},
			700: {
				theme: {
					components: {
						result: {
							detailSlot: [<BreakPointDetailSlot />],
						},
					},
				},
			},
		};

		mount(
			<RecommendationBundle
				controller={controller}
				breakpoints={customBreakpoints}
				theme={componentTheme}
				onAddToCart={cy.stub().as('onAddToCart')}
			/>
		);

		cy.get('.theme-detail-slot').should('have.length', 0);
		cy.get('.breakpoint-detail-slot').should('have.length', 5);

		// Change the viewport to 500px.
		cy.viewport(500, 750);

		cy.get('.theme-detail-slot').should('have.length', 5);
		cy.get('.breakpoint-detail-slot').should('have.length', 0);

		// reset the viewport to 1200px.
		cy.viewport(1200, 750);
	});

	it('does not send impression events for the bundle seed product', () => {
		const seedResult = controller.store.results.filter((r) => r.bundleSeed).pop();
		const nonSeedResults = controller.store.results.filter((r) => !r.bundleSeed);

		cy.spy(controller.track.product, 'impression').as('impression');

		// carousel.enabled: false renders all results inline (no Swiper) so all are in viewport.
		// lazyRender.enabled: false makes the component visible immediately.
		// The seed still gets track={{ impression: false }} via the renderedResults mapping.
		mount(
			<RecommendationBundle
				controller={controller}
				carousel={{ enabled: false }}
				lazyRender={{ enabled: false }}
				onAddToCart={cy.stub().as('onAddToCart')}
			/>
		);

		cy.get('.ss__recommendation-bundle').should('exist');

		// Non-seed results should have triggered impressions (all rendered inline and in viewport).
		// These retry through the minimum visible time, so no fixed wait is needed - and once they
		// have all fired, the seed's identical visibility window has conclusively passed too.
		nonSeedResults.forEach((result) => {
			cy.get('@impression', { timeout: 6000 }).should('have.been.calledWith', result);
		});

		// Seed must never have triggered an impression —
		// RecommendationBundle passes track={{ impression: false }} to the seed's ResultTracker
		cy.get('@impression').should('not.have.been.calledWith', seedResult);
	});
});
