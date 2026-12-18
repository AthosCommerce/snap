import { h } from 'preact';
import { useState } from 'preact/hooks';
import { render, fireEvent, waitFor } from '@testing-library/preact';

import { ThemeProvider, SnapProvider } from '../../../providers';
import { Gallery } from './Gallery';
import { Modal } from '../Modal';

const IMAGES = ['http://example.com/a.jpg', 'http://example.com/b.jpg', 'http://example.com/c.jpg'];

// jsdom's TouchEvent constructor drops plain {clientX} points (it requires real Touch
// instances), so build a generic event and attach the touch list as an own property. preact
// passes the native event straight to the handler, which reads `touches`/`changedTouches`.
const fireTouch = (node: Element, type: 'touchstart' | 'touchend', point: { clientX: number; clientY: number }) => {
	const event = new Event(type, { bubbles: true, cancelable: true });
	const key = type === 'touchstart' ? 'touches' : 'changedTouches';
	(event as any)[key] = [point];
	fireEvent(node, event);
};

// jsdom has no PointerEvent constructor (fireEvent.pointerDown drops clientX/clientY) and no
// onpointerdown IDL attribute, so preact registers the listener under the camelCase type
// ("PointerDown" rather than "pointerdown"). Dispatch a MouseEvent under that type — the handlers
// only read clientX/clientY/pointerId. Returns false when preventDefault was called.
const firePointer = (node: Element, type: 'PointerDown' | 'PointerMove' | 'PointerUp', init: { clientX: number; clientY: number }) => {
	const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init });
	(event as any).pointerId = 1;
	return fireEvent(node, event);
};

describe('Gallery', () => {
	it('renders nothing when closed', () => {
		render(<Gallery images={IMAGES} open={false} />);
		expect(document.querySelector('.ss__gallery')).toBeNull();
	});

	it('renders nothing when there are no images', () => {
		render(<Gallery images={[]} open={true} />);
		expect(document.querySelector('.ss__gallery')).toBeNull();
	});

	it('renders a registered customComponent in place of the gallery, passing it the gallery props', async () => {
		const snap = {
			templates: {
				library: {
					import: {
						component: {
							gallery: {
								CustomGallery: async () => (props: any) => <div className="custom-gallery">{props.images.length} images</div>,
							},
						},
					},
				},
			},
		} as any;

		const rendered = render(
			<SnapProvider snap={snap}>
				<Gallery images={IMAGES} open={true} customComponent="CustomGallery" />
			</SnapProvider>
		);

		await waitFor(() => {
			expect(rendered.container.querySelector('.custom-gallery')?.textContent).toBe('3 images');
		});
		expect(document.querySelector('.ss__gallery')).toBeNull();
	});

	it('opens at the provided startIndex and shows that image', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={1} />);
		const img = document.querySelector('.ss__gallery__image img') as HTMLImageElement;
		expect(img).not.toBeNull();
		expect(img.getAttribute('src')).toBe(IMAGES[1]);
		// Counter reflects 1-based position.
		expect(document.querySelector('.ss__gallery__counter')!.textContent).toBe('2 / 3');
	});

	it('advances to the next image (and wraps around)', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={2} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;
		expect(img().getAttribute('src')).toBe(IMAGES[2]);

		fireEvent.click(document.querySelector('.ss__gallery__nav--next')!);
		// Wraps from last back to first.
		expect(img().getAttribute('src')).toBe(IMAGES[0]);
	});

	it('goes to the previous image (and wraps around)', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={0} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;

		fireEvent.click(document.querySelector('.ss__gallery__nav--prev')!);
		expect(img().getAttribute('src')).toBe(IMAGES[2]);
	});

	it('renders the controls via the Button atom (svg icons, not glyphs)', () => {
		render(<Gallery images={IMAGES} open={true} />);
		for (const hook of [
			'.ss__gallery__zoom-out',
			'.ss__gallery__zoom-in',
			'.ss__gallery__close',
			'.ss__gallery__nav--prev',
			'.ss__gallery__nav--next',
		]) {
			const control = document.querySelector(hook)!;
			expect(control).not.toBeNull();
			expect(control.querySelector('svg')).not.toBeNull();
		}
	});

	// The zoom transform is passed as a `style` prop to the Image atom, which merges it into the
	// emotion styles on the `.ss__gallery__image` wrapper — so read it via getComputedStyle.
	const transform = () => getComputedStyle(document.querySelector('.ss__gallery__image')!).transform;

	it('zooms in and out via the toolbar buttons (scale transform)', () => {
		render(<Gallery images={IMAGES} open={true} />);
		const zoomIn = document.querySelector('.ss__gallery__zoom-in')!;
		const zoomOut = document.querySelector('.ss__gallery__zoom-out')!;

		// Starts at scale(1); zoom-out disabled at minimum.
		expect(transform()).toContain('scale(1)');
		expect(zoomOut.className).toContain('ss__button--disabled');

		// Clicking the disabled zoom-out must not drop below the minimum scale.
		const transformAtMin = transform();
		fireEvent.click(zoomOut);
		expect(transform()).toBe(transformAtMin);
		expect(transform()).toContain('scale(1)');

		fireEvent.click(zoomIn);
		expect(transform()).toContain('scale(1.5)');
		expect(zoomOut.className).not.toContain('ss__button--disabled');

		fireEvent.click(zoomOut);
		expect(transform()).toContain('scale(1)');
	});

	it('does not zoom past the maximum', () => {
		render(<Gallery images={IMAGES} open={true} />);
		const zoomIn = document.querySelector('.ss__gallery__zoom-in')!;

		// MIN=1, MAX=4, STEP=0.5 → 6 clicks would be 4.0 (clamped). Click extra to ensure clamp.
		for (let i = 0; i < 10; i++) fireEvent.click(zoomIn);
		expect(transform()).toContain('scale(4)');
		expect(zoomIn.className).toContain('ss__button--disabled');

		// Clicking the now-disabled zoom-in must not push past the maximum scale.
		const transformAtMax = transform();
		fireEvent.click(zoomIn);
		expect(transform()).toBe(transformAtMax);
		expect(transform()).toContain('scale(4)');
	});

	it('pans the image by dragging while zoomed in', () => {
		render(<Gallery images={IMAGES} open={true} />);
		const img = document.querySelector('.ss__gallery__image img')!;
		fireEvent.click(document.querySelector('.ss__gallery__zoom-in')!);

		firePointer(img, 'PointerDown', { clientX: 100, clientY: 100 });
		firePointer(img, 'PointerMove', { clientX: 140, clientY: 130 });
		expect(transform()).toContain('translate(40px, 30px)');

		// Drag ends on pointerup; further movement must not pan.
		firePointer(img, 'PointerUp', { clientX: 140, clientY: 130 });
		firePointer(img, 'PointerMove', { clientX: 200, clientY: 200 });
		expect(transform()).toContain('translate(40px, 30px)');
	});

	it('does not pan on drag when not zoomed', () => {
		render(<Gallery images={IMAGES} open={true} />);
		const img = document.querySelector('.ss__gallery__image img')!;

		firePointer(img, 'PointerDown', { clientX: 100, clientY: 100 });
		firePointer(img, 'PointerMove', { clientX: 140, clientY: 130 });
		expect(transform()).toContain('translate(0px, 0px)');
	});

	it('suppresses native image dragging so pointer-panning can work', () => {
		render(<Gallery images={IMAGES} open={true} />);
		const img = document.querySelector('.ss__gallery__image img')!;

		// A default-draggable <img> starts a native HTML5 drag on mousedown, which cancels the
		// pointermove stream the pan relies on.
		expect(img.getAttribute('draggable')).toBe('false');
		// Touch gestures must not be claimed by the browser (scroll/pinch) while panning. jsdom's
		// getComputedStyle does not support touch-action, so check the CSSOM rules emotion inserted.
		const cssText = Array.from(document.styleSheets)
			.flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
			.join('');
		expect(cssText).toContain('touch-action: none');

		// While zoomed, pointerdown is cancelled to block selection/drag defaults from hijacking the pan.
		fireEvent.click(document.querySelector('.ss__gallery__zoom-in')!);
		const notPrevented = firePointer(img, 'PointerDown', { clientX: 100, clientY: 100 });
		expect(notPrevented).toBe(false);
	});

	it('invokes onClose when the close button is clicked', () => {
		const onClose = jest.fn();
		render(<Gallery images={IMAGES} open={true} onClose={onClose} />);

		const close = document.querySelector('.ss__gallery__close')!;
		expect(close.querySelector('svg')).not.toBeNull();
		fireEvent.click(close);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('invokes onClose on Escape and navigates with arrow keys', () => {
		const onClose = jest.fn();
		render(<Gallery images={IMAGES} open={true} startIndex={0} onClose={onClose} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;

		fireEvent.keyDown(window, { key: 'ArrowRight' });
		expect(img().getAttribute('src')).toBe(IMAGES[1]);

		fireEvent.keyDown(window, { key: 'Escape' });
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('dismisses when the backdrop (stage) is clicked, but not when the image is clicked', () => {
		const onClose = jest.fn();
		render(<Gallery images={IMAGES} open={true} onClose={onClose} />);

		// Clicking the image must NOT close.
		fireEvent.click(document.querySelector('.ss__gallery__image img')!);
		expect(onClose).not.toHaveBeenCalled();

		// Clicking the stage backdrop itself closes.
		fireEvent.click(document.querySelector('.ss__gallery__stage')!);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('paginates to the next image on a left swipe (touch)', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={0} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;
		const stage = document.querySelector('.ss__gallery__stage')!;

		// Swipe left (start right, end left) → next image.
		fireTouch(stage, 'touchstart', { clientX: 200, clientY: 100 });
		fireTouch(stage, 'touchend', { clientX: 120, clientY: 105 });
		expect(img().getAttribute('src')).toBe(IMAGES[1]);
	});

	it('paginates to the previous image on a right swipe (touch)', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={1} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;
		const stage = document.querySelector('.ss__gallery__stage')!;

		// Swipe right (start left, end right) → previous image.
		fireTouch(stage, 'touchstart', { clientX: 100, clientY: 100 });
		fireTouch(stage, 'touchend', { clientX: 220, clientY: 110 });
		expect(img().getAttribute('src')).toBe(IMAGES[0]);
	});

	it('ignores small or vertical swipes', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={0} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;
		const stage = document.querySelector('.ss__gallery__stage')!;

		// Below threshold → no change.
		fireTouch(stage, 'touchstart', { clientX: 200, clientY: 100 });
		fireTouch(stage, 'touchend', { clientX: 180, clientY: 100 });
		expect(img().getAttribute('src')).toBe(IMAGES[0]);

		// Dominantly vertical → no change.
		fireTouch(stage, 'touchstart', { clientX: 200, clientY: 100 });
		fireTouch(stage, 'touchend', { clientX: 150, clientY: 300 });
		expect(img().getAttribute('src')).toBe(IMAGES[0]);
	});

	it('does not paginate on swipe while zoomed in', () => {
		render(<Gallery images={IMAGES} open={true} startIndex={0} />);
		const img = () => document.querySelector('.ss__gallery__image img') as HTMLImageElement;
		const stage = document.querySelector('.ss__gallery__stage')!;

		// Zoom in first; horizontal drag then pans rather than paginating.
		fireEvent.click(document.querySelector('.ss__gallery__zoom-in')!);
		fireTouch(stage, 'touchstart', { clientX: 200, clientY: 100 });
		fireTouch(stage, 'touchend', { clientX: 120, clientY: 105 });
		expect(img().getAttribute('src')).toBe(IMAGES[0]);
	});

	it('hides the prev/next navigation when there is only one image', () => {
		render(<Gallery images={['http://example.com/only.jpg']} open={true} />);
		expect(document.querySelector('.ss__gallery__nav--next')).toBeNull();
		expect(document.querySelector('.ss__gallery__nav--prev')).toBeNull();
		// Counter only shown for multiple images.
		expect(document.querySelector('.ss__gallery__counter')).toBeNull();
		// But the (zoomable) image is still rendered.
		expect(document.querySelector('.ss__gallery__image img')).not.toBeNull();
	});

	describe('accessibility and lang', () => {
		it('exposes dialog semantics and a useA11y focus trap on the gallery root', () => {
			render(<Gallery images={IMAGES} open={true} />);
			const gallery = document.querySelector('.ss__gallery') as HTMLElement;
			expect(gallery).toHaveAttribute('role', 'dialog');
			expect(gallery).toHaveAttribute('aria-modal', 'true');
			expect(gallery).toHaveAttribute('aria-label', 'Image gallery');
			expect(gallery).toHaveAttribute('ss-a11y');
			expect(gallery).toHaveAttribute('tabindex', '0');
		});

		it('renders the default control aria-labels via lang', () => {
			render(<Gallery images={IMAGES} open={true} />);
			expect(document.querySelector('.ss__gallery__zoom-out')).toHaveAttribute('aria-label', 'Zoom out');
			expect(document.querySelector('.ss__gallery__zoom-in')).toHaveAttribute('aria-label', 'Zoom in');
			expect(document.querySelector('.ss__gallery__close')).toHaveAttribute('aria-label', 'Close gallery');
			expect(document.querySelector('.ss__gallery__nav--prev')).toHaveAttribute('aria-label', 'Previous image');
			expect(document.querySelector('.ss__gallery__nav--next')).toHaveAttribute('aria-label', 'Next image');
		});

		it('lang props override the default aria-labels', () => {
			const lang = {
				gallery: { attributes: { 'aria-label': 'Bildergalerie' } },
				closeButton: { attributes: { 'aria-label': 'Galerie schließen' } },
				nextButton: { attributes: { 'aria-label': 'Nächstes Bild' } },
			};
			render(<Gallery images={IMAGES} open={true} lang={lang} />);
			expect(document.querySelector('.ss__gallery')).toHaveAttribute('aria-label', 'Bildergalerie');
			expect(document.querySelector('.ss__gallery__close')).toHaveAttribute('aria-label', 'Galerie schließen');
			expect(document.querySelector('.ss__gallery__nav--next')).toHaveAttribute('aria-label', 'Nächstes Bild');
		});

		it('closes exactly once when Escape fires inside the focus trap (no double-handling by the window listener)', () => {
			const onClose = jest.fn();
			render(<Gallery images={IMAGES} open={true} onClose={onClose} />);
			const gallery = document.querySelector('.ss__gallery') as HTMLElement;
			fireEvent.keyDown(gallery, { key: 'Escape', keyCode: 27 });
			expect(onClose).toHaveBeenCalledTimes(1);
		});

		it('traps Tab within the gallery controls', () => {
			render(<Gallery images={IMAGES} open={true} />);
			const gallery = document.querySelector('.ss__gallery') as HTMLElement;
			const first = document.querySelector('.ss__gallery__zoom-out') as HTMLElement;
			const last = document.querySelector('.ss__gallery__nav--next') as HTMLElement;

			// Tab from the last focusable element wraps to the first.
			last.focus();
			fireEvent.keyDown(gallery, { key: 'Tab', keyCode: 9 });
			expect(document.activeElement).toBe(first);

			// Shift+Tab from the first focusable element wraps back to the last.
			fireEvent.keyDown(gallery, { key: 'Tab', keyCode: 9, shiftKey: true });
			expect(document.activeElement).toBe(last);
		});

		it('moves focus to the close button on open and restores it on close', () => {
			const outerButton = document.createElement('button');
			document.body.appendChild(outerButton);
			outerButton.focus();
			expect(document.activeElement).toBe(outerButton);

			const rendered = render(<Gallery images={IMAGES} open={false} />);
			rendered.rerender(<Gallery images={IMAGES} open={true} />);
			expect(document.activeElement).toBe(document.querySelector('.ss__gallery__close'));

			rendered.rerender(<Gallery images={IMAGES} open={false} />);
			expect(document.activeElement).toBe(outerButton);
			document.body.removeChild(outerButton);
		});
	});

	// The gallery's own stylesheet must not out-specify sub-component prop styling — button and
	// icon chrome is passed as props so that templates theme overrides keep the final say.
	describe('templates theme overrides on sub-components', () => {
		const templatesTheme = (components: Record<string, unknown>) =>
			({
				type: 'templates',
				components,
			} as any);

		it('applies button color and borderColor overrides (e.g. `gallery button.zoom-in`)', () => {
			render(
				<ThemeProvider theme={templatesTheme({ 'gallery button.zoom-in': { color: 'blue', borderColor: 'red' } })}>
					<Gallery images={IMAGES} open={true} />
				</ThemeProvider>
			);

			const zoomIn = document.querySelector('.ss__gallery__zoom-in')!;
			expect(getComputedStyle(zoomIn).color).toBe('blue');
			expect(getComputedStyle(zoomIn).borderColor).toBe('red');

			// unnamed buttons keep the defaults
			const zoomOut = document.querySelector('.ss__gallery__zoom-out')!;
			expect(getComputedStyle(zoomOut).color).toBe('rgb(255, 255, 255)');
			expect(getComputedStyle(zoomOut).borderColor).toBe('transparent');
		});

		it('icons follow the button color via currentColor, and `gallery icon` overrides beat it', () => {
			const rendered = render(
				<ThemeProvider theme={templatesTheme({ 'gallery button.zoom-in': { color: 'blue' } })}>
					<Gallery images={IMAGES} open={true} />
				</ThemeProvider>
			);
			expect(getComputedStyle(document.querySelector('.ss__gallery__zoom-in .ss__icon')!).fill).toBe('currentColor');

			rendered.unmount();
			render(
				<ThemeProvider theme={templatesTheme({ 'gallery icon': { color: 'red' } })}>
					<Gallery images={IMAGES} open={true} />
				</ThemeProvider>
			);
			expect(getComputedStyle(document.querySelector('.ss__gallery__zoom-in .ss__icon')!).fill).toBe('red');
		});
	});

	describe('ssGalleryOpen body class', () => {
		// closes itself through onClose, as the gallery's consumers do
		const StatefulGallery = ({ startOpen = true }: { startOpen?: boolean }) => {
			const [open, setOpen] = useState(startOpen);
			return (
				<div>
					<button className="open-gallery" onClick={() => setOpen(true)}>
						open
					</button>
					<Gallery images={IMAGES} open={open} onClose={() => setOpen(false)} />
				</div>
			);
		};

		beforeEach(() => {
			document.body.className = 'siteClass';
		});

		afterEach(() => {
			document.body.className = '';
		});

		it('adds the class while open and removes it when the close button is clicked', () => {
			render(<StatefulGallery />);
			expect(document.body.className).toBe('siteClass ssGalleryOpen');

			fireEvent.click(document.querySelector('.ss__gallery__close')!);
			expect(document.querySelector('.ss__gallery')).toBeNull();
			expect(document.body.className).toBe('siteClass');
		});

		it('removes the class when Escape closes the gallery', () => {
			render(<StatefulGallery />);
			expect(document.body.className).toBe('siteClass ssGalleryOpen');

			fireEvent.keyDown(window, { key: 'Escape' });
			expect(document.body.className).toBe('siteClass');

			fireEvent.click(document.querySelector('.open-gallery')!);
			expect(document.body.className).toBe('siteClass ssGalleryOpen');
		});

		it('does not add the class while closed or without images', () => {
			const rendered = render(<Gallery images={IMAGES} open={false} />);
			expect(document.body.className).toBe('siteClass');

			rendered.rerender(<Gallery images={[]} open={true} />);
			expect(document.body.className).toBe('siteClass');
		});

		it('removes the class on unmount', () => {
			const rendered = render(<Gallery images={IMAGES} open={true} />);
			expect(document.body.className).toBe('siteClass ssGalleryOpen');

			rendered.unmount();
			expect(document.body.className).toBe('siteClass');
		});

		it('a bodyClassName prop replaces ssGalleryOpen', () => {
			const rendered = render(<Gallery images={IMAGES} open={true} bodyClassName="customGalleryOpen" />);
			expect(document.body.className).toBe('siteClass customGalleryOpen');

			rendered.unmount();
			expect(document.body.className).toBe('siteClass');
		});

		it('a theme override of bodyClassName replaces ssGalleryOpen', () => {
			const theme: any = { type: 'templates', components: { gallery: { bodyClassName: 'customGalleryOpen' } } };
			const rendered = render(
				<ThemeProvider theme={theme}>
					<Gallery images={IMAGES} open={true} />
				</ThemeProvider>
			);
			expect(document.body.className).toBe('siteClass customGalleryOpen');

			rendered.unmount();
			expect(document.body.className).toBe('siteClass');
		});

		it('adds no class when bodyClassName is an empty string', () => {
			render(<Gallery images={IMAGES} open={true} bodyClassName="" />);
			expect(document.body.className).toBe('siteClass');
		});

		it('adds no class when a customComponent replaces the gallery', async () => {
			const snap = {
				templates: {
					library: {
						import: {
							component: {
								gallery: {
									CustomGallery: async () => () => <div className="custom-gallery">custom</div>,
								},
							},
						},
					},
				},
			} as any;

			const rendered = render(
				<SnapProvider snap={snap}>
					<Gallery images={IMAGES} open={true} customComponent="CustomGallery" />
				</SnapProvider>
			);
			expect(document.body.className).toBe('siteClass');

			await waitFor(() => expect(rendered.container.querySelector('.custom-gallery')).not.toBeNull());
			expect(document.body.className).toBe('siteClass');
		});

		it('closing the gallery inside an open modal leaves the modal class in place', () => {
			const rendered = render(
				<Modal open={true} bodyClassName="ssQuickviewOpen">
					<StatefulGallery />
				</Modal>
			);
			expect(document.body.className).toBe('siteClass ssGalleryOpen ssQuickviewOpen');

			fireEvent.keyDown(window, { key: 'Escape' });
			expect(document.body.className).toBe('siteClass ssQuickviewOpen');

			rendered.rerender(
				<Modal open={false} bodyClassName="ssQuickviewOpen">
					<StatefulGallery />
				</Modal>
			);
			expect(document.body.className).toBe('siteClass');
		});
	});
});
