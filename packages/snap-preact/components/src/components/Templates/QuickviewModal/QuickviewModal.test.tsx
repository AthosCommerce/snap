import { h } from 'preact';
import { render, fireEvent, act } from '@testing-library/preact';
import { observable, runInAction } from 'mobx';

// QuickviewLayout (rendered inside the Modal) pulls in Carousel/VariantSelection/badges; mock the
// heavy molecules so these container tests stay focused on open/close + focus behavior.
jest.mock('../../Molecules/Carousel', () => {
	const { h: hh } = require('preact');
	return {
		Carousel: ({ children, className }: any) => hh('div', { className: `ss__carousel-mock ${className || ''}` }, children),
	};
});
jest.mock('../../Molecules/VariantSelection', () => {
	const { h: hh } = require('preact');
	return {
		VariantSelection: ({ selection, type }: any) =>
			hh('div', { className: 'ss__variant-selection-mock', 'data-field': selection?.field, 'data-type': type ?? '' }),
	};
});
jest.mock('../../Molecules/OverlayBadge', () => {
	const { h: hh } = require('preact');
	return {
		OverlayBadge: ({ children }: any) => hh('div', { className: 'ss__overlay-badge-mock' }, children),
	};
});
jest.mock('../../Molecules/CalloutBadge', () => {
	const { h: hh } = require('preact');
	return {
		CalloutBadge: () => hh('div', { className: 'ss__callout-badge-mock' }),
	};
});

import { ThemeProvider } from '../../../providers';
import { QuickviewModal } from './QuickviewModal';

function makeQuickviewManager(overrides: any = {}) {
	const defaultStore = {
		isOpen: false,
		product: undefined,
		loading: false,
		resolvedConfig: undefined,
		error: undefined,
		close: jest.fn(),
	};

	const defaultTrack = {
		product: { clickThrough: jest.fn(), click: jest.fn(), impression: jest.fn(), addToCart: jest.fn() },
	};

	const quickviewManager: any = {
		type: 'quickview',
		store: defaultStore,
		track: defaultTrack,
		...overrides,
	};

	if (overrides.store) {
		quickviewManager.store = { ...defaultStore, ...overrides.store };
	}

	quickviewManager.close ??= jest.fn();
	const close = quickviewManager.close;
	return { quickviewManager, close };
}

const storeProduct = {
	id: 'mine',
	mappings: { core: { name: 'Mine', imageUrl: 'http://example.com/main.jpg' } },
	attributes: {},
};

// a priced product with a description and url, so every default row except variants has something to show
const detailedProduct = {
	id: 'mine',
	mappings: { core: { name: 'Mine', price: 24, url: '/mine', description: 'Soft', imageUrl: 'http://example.com/main.jpg' } },
	attributes: {},
};

// each layout row directly inside `root`, as the quickview (or mock) classnames of its modules
const rowModules = (root: Element) =>
	[...root.querySelectorAll(':scope > .ss__quickview__row')].map((row) =>
		[...row.children].map((child) =>
			[...child.classList].find((name) => (name.startsWith('ss__quickview__') && !name.startsWith('ss__quickview__row')) || name.endsWith('-mock'))
		)
	);

describe('QuickviewModal', () => {
	it('renders no modal content when the store is closed', () => {
		const { quickviewManager } = makeQuickviewManager({ store: { isOpen: false, product: storeProduct } });
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
		expect(rendered.container.querySelector('.ss__quickview__content')).toBeNull();
	});

	it('renders the quickview layout content inside the modal when open', () => {
		const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
		expect(rendered.container.querySelector('.ss__quickview')).not.toBeNull();
		expect(rendered.container.querySelector('.ss__quickview__content')).not.toBeNull();
		expect(rendered.getByText('Mine')).toBeInTheDocument();
	});

	it('defaults to the slideshow beside the details: price under the title and the quantity picker beside add to cart', () => {
		const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: detailedProduct } });
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);

		expect(rendered.container.querySelector('.ss__quickview__column--c1 .ss__quickview__slideshow')).not.toBeNull();
		// the empty row is productDetailTable (no displayFields); variantSelections renders no row without selections
		expect(rowModules(rendered.container.querySelector('.ss__quickview__column--c2')!)).toEqual([
			['ss__quickview__title'],
			['ss__quickview__price'],
			['ss__callout-badge-mock'],
			['ss__quickview__quantity-picker', 'ss__quickview__add-to-cart'],
			['ss__quickview__description'],
			[],
			['ss__quickview__go-to-product'],
		]);
	});

	it('renders null and warns when no quickview manager is provided', () => {
		const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
		// @ts-ignore - omitting the required manager is the case under test
		const rendered = render(<QuickviewModal />);
		expect(rendered.container.querySelector('.ss__quickview')).toBeNull();
		expect(warn).toHaveBeenCalled();
		warn.mockRestore();
	});

	it('closes the store when the overlay is clicked', () => {
		const { quickviewManager, close } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
		const overlay = rendered.container.querySelector('.ss__modal__overlay') as HTMLElement;
		expect(overlay).not.toBeNull();
		fireEvent.click(overlay);
		expect(close).toHaveBeenCalled();
	});

	it('closes the store when the close button is clicked', () => {
		const { quickviewManager, close } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
		const closeEl = rendered.container.querySelector('.ss__quickview__close') as HTMLElement;
		fireEvent.click(closeEl);
		expect(close).toHaveBeenCalled();
	});

	it('focuses the close button when the modal opens', () => {
		const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
		render(<QuickviewModal quickviewManager={quickviewManager} />);
		const closeEl = document.querySelector('.ss__quickview__close') as HTMLElement;
		expect(closeEl).not.toBeNull();
		expect(document.activeElement).toBe(closeEl);
	});

	it('restores focus to the previously focused element when the modal closes', () => {
		const outerButton = document.createElement('button');
		document.body.appendChild(outerButton);
		outerButton.focus();
		expect(document.activeElement).toBe(outerButton);

		const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
		expect(document.activeElement).toBe(document.querySelector('.ss__quickview__close'));

		const { quickviewManager: closedManager } = makeQuickviewManager({ store: { isOpen: false, product: storeProduct } });
		rendered.rerender(<QuickviewModal quickviewManager={closedManager} />);

		expect(document.activeElement).toBe(outerButton);
		document.body.removeChild(outerButton);
	});

	it('forwards lang to the quickview layout', () => {
		const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
		const lang = {
			quickview: { attributes: { 'aria-label': 'Schnellansicht' } },
			closeButton: { attributes: { 'aria-label': 'Schließen' } },
		};
		const rendered = render(<QuickviewModal quickviewManager={quickviewManager} lang={lang} />);

		expect(rendered.container.querySelector('.ss__quickview__content')).toHaveAttribute('aria-label', 'Schnellansicht');
		expect(rendered.container.querySelector('.ss__quickview__close')).toHaveAttribute('aria-label', 'Schließen');
	});

	describe('impression tracking', () => {
		let observerCallbacks: Map<Element, IntersectionObserverCallback>;

		beforeEach(() => {
			jest.useFakeTimers();
			observerCallbacks = new Map();

			const mockIntersectionObserver = jest.fn((callback: IntersectionObserverCallback, options?: IntersectionObserverInit) => ({
				observe: jest.fn((element: Element) => {
					observerCallbacks.set(element, callback);
				}),
				unobserve: jest.fn((element: Element) => {
					observerCallbacks.delete(element);
				}),
				disconnect: jest.fn(() => {
					observerCallbacks.clear();
				}),
				root: null,
				rootMargin: options?.rootMargin || '0px',
				thresholds: Array.isArray(options?.threshold) ? options.threshold : [options?.threshold || 0],
				takeRecords: jest.fn(() => []),
			}));

			//@ts-ignore
			window.IntersectionObserver = mockIntersectionObserver;
		});

		afterEach(() => {
			jest.runOnlyPendingTimers();
			jest.useRealTimers();
			observerCallbacks.clear();
			//@ts-ignore
			delete window.IntersectionObserver;
		});

		const triggerIntersection = () => {
			observerCallbacks.forEach((callback, element) => {
				callback(
					[
						{
							target: element,
							isIntersecting: true,
							intersectionRatio: 0.8,
							boundingClientRect: element.getBoundingClientRect(),
							intersectionRect: element.getBoundingClientRect(),
							rootBounds: null,
							time: Date.now(),
						} as IntersectionObserverEntry,
					],
					{} as IntersectionObserver
				);
			});
			// satisfy the impression observer's minimum visible time (1000ms)
			act(() => {
				jest.advanceTimersByTime(1000);
			});
		};

		it('tracks an impression for the displayed product when the quickview content is viewed', () => {
			const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
			render(<QuickviewModal quickviewManager={quickviewManager} />);

			triggerIntersection();

			expect(quickviewManager.track.product.impression).toHaveBeenCalledTimes(1);
			expect(quickviewManager.track.product.impression).toHaveBeenCalledWith(storeProduct);
		});

		it('does not track a click when the quickview content is clicked', () => {
			const { quickviewManager } = makeQuickviewManager({ store: { isOpen: true, product: storeProduct } });
			const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);

			triggerIntersection();

			const content = rendered.container.querySelector('.ss__quickview__content') as HTMLElement;
			fireEvent.click(content);

			expect(quickviewManager.track.product.click).not.toHaveBeenCalled();
			expect(quickviewManager.track.product.clickThrough).not.toHaveBeenCalled();
		});
	});

	describe('ssQuickviewOpen body class', () => {
		// an observable store whose close() really closes it, as QuickviewManager's does
		const makeLiveQuickviewManager = () => {
			const { quickviewManager } = makeQuickviewManager();
			quickviewManager.store = observable({ isOpen: false, product: storeProduct, loading: false });
			quickviewManager.close = jest.fn(() => runInAction(() => (quickviewManager.store.isOpen = false)));
			return quickviewManager;
		};
		const setOpen = async (quickviewManager: any, isOpen: boolean) => {
			await act(async () => {
				runInAction(() => (quickviewManager.store.isOpen = isOpen));
			});
		};

		afterEach(() => {
			document.body.className = '';
		});

		it('adds the class while open and removes it when the overlay is clicked', async () => {
			document.body.className = 'siteClass';
			const quickviewManager = makeLiveQuickviewManager();
			const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
			expect(document.body.className).toBe('siteClass');

			await setOpen(quickviewManager, true);
			expect(document.body.className).toBe('siteClass ssQuickviewOpen');

			await act(async () => {
				fireEvent.click(rendered.container.querySelector('.ss__modal__overlay')!);
			});
			expect(quickviewManager.close).toHaveBeenCalledTimes(1);
			expect(document.body.className).toBe('siteClass');
		});

		it('removes the class when Escape closes it and on unmount', async () => {
			document.body.className = 'siteClass';
			const quickviewManager = makeLiveQuickviewManager();
			const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);

			await setOpen(quickviewManager, true);
			expect(document.body.className).toBe('siteClass ssQuickviewOpen');

			await act(async () => {
				fireEvent.keyDown(window, { key: 'Escape' });
			});
			expect(document.body.className).toBe('siteClass');

			await setOpen(quickviewManager, true);
			expect(document.body.className).toBe('siteClass ssQuickviewOpen');

			rendered.unmount();
			expect(document.body.className).toBe('siteClass');
		});

		it('a theme override of the modal bodyClassName replaces ssQuickviewOpen', async () => {
			document.body.className = 'siteClass';
			const theme: any = { type: 'templates', components: { 'quickviewModal modal': { bodyClassName: 'customOpen' } } };
			const quickviewManager = makeLiveQuickviewManager();
			const rendered = render(
				<ThemeProvider theme={theme}>
					<QuickviewModal quickviewManager={quickviewManager} />
				</ThemeProvider>
			);

			await setOpen(quickviewManager, true);
			expect(document.body.className).toBe('siteClass customOpen');

			rendered.unmount();
			expect(document.body.className).toBe('siteClass');
		});

		it('closing the gallery inside the quickview leaves ssQuickviewOpen in place', async () => {
			document.body.className = 'siteClass';
			const quickviewManager = makeLiveQuickviewManager();
			const rendered = render(<QuickviewModal quickviewManager={quickviewManager} />);
			await setOpen(quickviewManager, true);

			await act(async () => {
				fireEvent.click(document.querySelector('.ss__quickview__slideshow .ss__slideshow__slide')!);
			});
			expect(document.querySelector('.ss__gallery')).not.toBeNull();
			expect(document.body.className).toBe('siteClass ssQuickviewOpen ssGalleryOpen');

			// Escape closes only the gallery, which is layered on top
			await act(async () => {
				fireEvent.keyDown(window, { key: 'Escape' });
			});
			expect(document.querySelector('.ss__gallery')).toBeNull();
			expect(quickviewManager.close).not.toHaveBeenCalled();
			expect(document.body.className).toBe('siteClass ssQuickviewOpen');

			await act(async () => {
				fireEvent.keyDown(window, { key: 'Escape' });
			});
			expect(document.body.className).toBe('siteClass');
		});
	});
});
