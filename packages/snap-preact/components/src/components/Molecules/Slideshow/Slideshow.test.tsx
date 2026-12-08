import { h } from 'preact';
import { render, fireEvent } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { Slideshow, SlideshowProps, SlideshowSlide } from './Slideshow';
import { ThemeProvider } from '@emotion/react';

// Mock ResizeObserver for jsdom
const OriginalResizeObserver = global.ResizeObserver;
beforeAll(() => {
	global.ResizeObserver = class ResizeObserver {
		callback: ResizeObserverCallback;
		constructor(callback: ResizeObserverCallback) {
			this.callback = callback;
		}
		observe() {}
		unobserve() {}
		disconnect() {}
	};
});
afterAll(() => {
	global.ResizeObserver = OriginalResizeObserver;
});

// Mock images for testing
const mockImages = [
	'https://example.com/image1.jpg',
	'https://example.com/image2.jpg',
	'https://example.com/image3.jpg',
	'https://example.com/image4.jpg',
	'https://example.com/image5.jpg',
	'https://example.com/image6.jpg',
];

const mockJSXImages = [
	{
		content: <div key="slide1">Custom Slide 1</div>,
	},
	{
		content: <div key="slide2">Custom Slide 2</div>,
	},
	{
		content: <div key="slide3">Custom Slide 3</div>,
	},
];

const defaultProps: SlideshowProps = {
	slides: mockImages,
};

// Mock setInterval and clearInterval for autoplay tests
let user: ReturnType<typeof userEvent.setup>;
beforeEach(async () => {
	jest.useFakeTimers();
	user = await userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
});

afterEach(() => {
	jest.runOnlyPendingTimers();
	jest.useRealTimers();
	jest.clearAllMocks();
});

describe('Slideshow Component', () => {
	describe('Basic Rendering', () => {
		it('renders slideshow with images', () => {
			const rendered = render(<Slideshow {...defaultProps} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();

			// Check for images - default slidesToShow is 4
			const images = rendered.container.querySelectorAll('img');
			expect(images.length).toBeGreaterThan(0);
		});

		it('renders with custom aria label', () => {
			const args: SlideshowProps = {
				...defaultProps,
				ariaLabel: 'Product gallery',
			};
			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toHaveAttribute('aria-label', 'Product gallery');
		});

		it('renders with aria-labelledby', () => {
			const args: SlideshowProps = { ...defaultProps, ariaLabelledBy: 'gallery-title' };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toHaveAttribute('aria-labelledby', 'gallery-title');
		});

		it('does not render when no images provided', () => {
			const args: SlideshowProps = { ...defaultProps, slides: [] };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.queryByRole('region');
			expect(slideshow).not.toBeInTheDocument();
		});

		it('applies custom className', () => {
			const args: SlideshowProps = { ...defaultProps, className: 'custom-slideshow', slides: mockImages };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toHaveClass('custom-slideshow');
		});

		it('uses fallback image when src is missing', () => {
			const imagesWithMissingSrc: SlideshowSlide[] = [{ alt: 'Missing image' }];

			//need to disable lazy loading for this test
			const theme = {
				components: {
					image: {
						lazy: false,
					},
				},
			};

			const args: SlideshowProps = {
				...defaultProps,
				slides: imagesWithMissingSrc,
				fallbackImage: 'fallback.jpg',
				slidesToShow: 1,
				theme,
			};

			const rendered = render(<Slideshow {...args} />);
			const image = rendered.container.querySelector('img');
			expect(image).toHaveAttribute('src', 'fallback.jpg');
		});
	});

	describe('Slides Configuration', () => {
		it('renders correct number of visible slides', () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 2 };

			const rendered = render(<Slideshow {...args} />);

			const images = rendered.getAllByRole('img');
			expect(images).toHaveLength(2);
		});

		it('handles single slide display', () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 1 };

			const rendered = render(<Slideshow {...args} />);

			const images = rendered.getAllByRole('img');
			expect(images).toHaveLength(1);
		});

		it('shows all images when slidesToShow exceeds image count', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages.slice(0, 2),
				slidesToShow: 5,
			};

			const rendered = render(<Slideshow {...args} />);

			const images = rendered.getAllByRole('img');
			expect(images).toHaveLength(2);
		});

		it('respects gap prop', () => {
			const args: SlideshowProps = { ...defaultProps, gap: 20 };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});
	});

	describe('Navigation', () => {
		it('renders navigation buttons when needed', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages,
				slidesToShow: 2,
				showNavigation: true,
			};

			const rendered = render(<Slideshow {...args} />);

			const prevButton = rendered.queryByLabelText(/previous/i);
			const nextButton = rendered.queryByLabelText(/next/i);

			// Should have navigation when there are more slides than visible
			expect(prevButton || nextButton).toBeTruthy();
		});

		it('hides navigation when showNavigation is false', () => {
			const args: SlideshowProps = { ...defaultProps, showNavigation: false };

			const rendered = render(<Slideshow {...args} />);

			const prevButton = rendered.queryByLabelText(/previous/i);
			const nextButton = rendered.queryByLabelText(/next/i);

			expect(prevButton).not.toBeInTheDocument();
			expect(nextButton).not.toBeInTheDocument();
		});

		it('navigates to next slides on button click', async () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages,
				slidesToShow: 2,
				slidesToMove: 1,
				showNavigation: true,
			};

			const rendered = render(<Slideshow {...args} />);

			const nextButton = rendered.getByLabelText(/next/i);

			// Click next
			await user.click(nextButton);

			// Should have triggered navigation (test that click works)
			expect(nextButton).toBeInTheDocument();
		});
		it('shows a not-allowed cursor on a disabled navigation button', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages,
				slidesToShow: 2,
				showNavigation: true,
			};

			const rendered = render(<Slideshow {...args} />);

			// Button renders a div, so the disabled state is a class rather than `:disabled`
			const prevButton = rendered.container.querySelector('.ss__slideshow__navigation--prev .ss__button')!;
			const nextButton = rendered.container.querySelector('.ss__slideshow__navigation--next .ss__button')!;
			expect(prevButton).toHaveClass('ss__button--disabled');
			expect(prevButton).toHaveStyle({ cursor: 'not-allowed' });
			expect(nextButton).not.toHaveClass('ss__button--disabled');
			expect(nextButton).toHaveStyle({ cursor: 'pointer' });
		});
	});

	describe('Fixed Slide Width', () => {
		// jsdom reports offsetWidth as 0 - stub the measured container width
		let containerWidth = 0;
		let offsetWidthDescriptor: PropertyDescriptor | undefined;

		beforeEach(() => {
			offsetWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
			Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
				configurable: true,
				get() {
					return containerWidth;
				},
			});
		});

		afterEach(() => {
			if (offsetWidthDescriptor) {
				Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidthDescriptor);
			}
		});

		// each slide takes 28 + 5 = 33px (a 2.5px margin on each side), so 5 slides make a 165px track
		const args: SlideshowProps = {
			...defaultProps,
			slides: mockImages.slice(0, 5),
			slideWidth: 28,
			gap: 5,
			slidesToMove: 1,
			loop: false,
			showNavigation: true,
		};

		it('ends flush with the last slide instead of scrolling past it into empty space', async () => {
			// 95.5px shows three slides with the third cut off by 1px
			containerWidth = 95.5;
			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const nextButton = rendered.container.querySelector('.ss__slideshow__navigation--next .ss__button')!;

			expect(track.style.transform).toBe('translateX(0px)');

			await user.click(nextButton);
			expect(track.style.transform).toBe('translateX(-33px)');

			// the last step is 34px - a full step plus the 1px still cut off - so it ends on the last slide
			await user.click(nextButton);
			expect(track.style.transform).toBe('translateX(-67px)');
			expect(nextButton).toHaveClass('ss__button--disabled');
		});

		it('counts a slide whose trailing margin is cut off as visible', async () => {
			// 130.5px fits four whole slides (the fourth ends at 129.5px) but not the fourth's trailing margin
			containerWidth = 130.5;
			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const nextButton = rendered.container.querySelector('.ss__slideshow__navigation--next .ss__button')!;

			expect(track.style.transform).toBe('translateX(0px)');
			expect(nextButton).not.toHaveClass('ss__button--disabled');

			// one click reaches the end, with no trailing few-pixel step
			await user.click(nextButton);
			expect(track.style.transform).toBe('translateX(-32px)');
			expect(nextButton).toHaveClass('ss__button--disabled');
		});

		it('does not offset the track or show navigation when every slide fits', () => {
			containerWidth = 200;
			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;

			expect(track.style.transform).toBe('translateX(0px)');
			expect(rendered.container.querySelector('.ss__slideshow__navigation')).not.toBeInTheDocument();
		});
	});

	describe('Pagination', () => {
		it('renders pagination dots when enabled', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages,
				slidesToShow: 2,
				slidesToMove: 1,
				showPagination: true,
			};

			const rendered = render(<Slideshow {...args} />);

			const pagination = rendered.queryByRole('tablist');
			if (pagination) {
				expect(pagination).toBeInTheDocument();
			}
		});

		it('hides pagination when showPagination is false', () => {
			const args: SlideshowProps = { ...defaultProps, showPagination: false };

			const rendered = render(<Slideshow {...args} />);

			const pagination = rendered.queryByRole('tablist');
			expect(pagination).not.toBeInTheDocument();
		});
	});

	describe('Keyboard Navigation', () => {
		it('slideshow is focusable', async () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 2 };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toHaveAttribute('tabIndex', '0');
		});

		it('handles keyboard events', async () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 2 };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			slideshow.focus();

			// Test that keyboard events don't throw errors
			await user.keyboard('{ArrowRight}');
			await user.keyboard('{ArrowLeft}');

			expect(slideshow).toBeInTheDocument();
		});
	});

	describe('Touch/Drag Functionality', () => {
		// jsdom reports offsetWidth as 0, which collapses the drag threshold to 0
		// and makes the drag-offset percentage math divide by zero - stub a real width.
		let offsetWidthDescriptor: PropertyDescriptor | undefined;

		beforeEach(() => {
			offsetWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
			Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
				configurable: true,
				get() {
					return 1000;
				},
			});
		});

		afterEach(() => {
			if (offsetWidthDescriptor) {
				Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidthDescriptor);
			}
		});

		// jsdom elements don't expose `ontouchstart`, so @testing-library/preact's
		// fireEvent.touchStart/Move/End fall back to a broken path (wrong event-type
		// casing, and it drops the `touches` init property). Dispatch raw touch
		// events directly instead so `touches` survives and the event name matches
		// what preact's listener is registered under.
		const touchEvent = (type: string, clientX: number) => {
			const event = new Event(type, { bubbles: true, cancelable: true });
			Object.defineProperty(event, 'touches', { value: [{ clientX }] });
			return event;
		};
		const touchStart = (el: Element, clientX: number) => fireEvent(el, touchEvent('touchstart', clientX));
		const touchMove = (el: Element, clientX: number) => fireEvent(el, touchEvent('touchmove', clientX));
		const touchEnd = (el: Element) => fireEvent(el, new Event('touchend', { bubbles: true, cancelable: true }));

		const getTrack = (rendered: ReturnType<typeof render>) => rendered.container.querySelector('.ss__slideshow__track')!;

		it('adds a dragging class on touch start', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const track = getTrack(rendered);

			touchStart(track, 500);

			expect(track).toHaveClass('ss__slideshow__track--dragging');
		});

		it('removes the dragging class on touch end', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const track = getTrack(rendered);

			touchStart(track, 500);
			touchEnd(track);

			expect(track).not.toHaveClass('ss__slideshow__track--dragging');
		});

		it('advances to the next slide group when dragged left past the threshold', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} slidesToMove={1} dragThreshold={50} />);
			const track = getTrack(rendered);

			touchStart(track, 500);
			touchMove(track, 400);
			touchEnd(track);

			expect(track).toHaveAttribute('aria-label', 'Slide group 1 of 5');
		});

		it('goes back to the previous slide group when dragged right past the threshold', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} slidesToMove={1} dragThreshold={50} />);
			const track = getTrack(rendered);

			// first advance one group so there's somewhere to go back to
			touchStart(track, 500);
			touchMove(track, 400);
			touchEnd(track);
			expect(track).toHaveAttribute('aria-label', 'Slide group 1 of 5');

			touchStart(track, 400);
			touchMove(track, 500);
			touchEnd(track);

			expect(track).toHaveAttribute('aria-label', 'Slide group 0 of 5');
		});

		it('does not change slides when the drag distance is below the threshold', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} slidesToMove={1} dragThreshold={50} />);
			const track = getTrack(rendered);

			touchStart(track, 500);
			touchMove(track, 490); // 10px, below the 50px threshold
			touchEnd(track);

			expect(track).toHaveAttribute('aria-label', 'Slide group 0 of 5');
		});

		it('does not advance past the last slide group when loop is disabled', () => {
			const rendered = render(
				<Slideshow {...defaultProps} slides={mockImages.slice(0, 4)} slidesToShow={2} slidesToMove={1} dragThreshold={50} loop={false} />
			);
			const track = getTrack(rendered);

			// drag left past the end more times than there are groups
			for (let i = 0; i < 3; i++) {
				touchStart(track, 500);
				touchMove(track, 400);
				touchEnd(track);
			}

			expect(track).toHaveAttribute('aria-label', 'Slide group 2 of 3');
		});

		it('wraps to the last slide group when dragged right past the first slide with loop enabled', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} slidesToMove={1} dragThreshold={50} loop={true} />);
			const track = getTrack(rendered);

			touchStart(track, 400);
			touchMove(track, 500);
			touchEnd(track);

			expect(track).toHaveAttribute('aria-label', 'Slide group 4 of 5');
		});

		it('ignores touch events when touchDragging is disabled', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} touchDragging={false} />);
			const track = getTrack(rendered);

			touchStart(track, 500);
			expect(track).not.toHaveClass('ss__slideshow__track--dragging');

			touchMove(track, 400);
			touchEnd(track);

			expect(track).toHaveAttribute('aria-label', 'Slide group 0 of 5');
		});

		it('disables touch dragging when all slides are already visible', () => {
			const rendered = render(<Slideshow {...defaultProps} slides={mockImages.slice(0, 2)} slidesToShow={4} />);
			const track = getTrack(rendered);

			touchStart(track, 500);

			expect(track).not.toHaveClass('ss__slideshow__track--dragging');
		});

		it('prevents default on touch move while dragging, but not otherwise', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const track = getTrack(rendered);

			const notDraggingResult = touchMove(track, 400);
			expect(notDraggingResult).toBe(true); // not prevented - allows page scroll

			touchStart(track, 500);
			const draggingResult = touchMove(track, 400);
			expect(draggingResult).toBe(false); // prevented - blocks page scroll while dragging
		});

		it('prevents default on a touch move that arrives before the drag-start render completes', async () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const track = getTrack(rendered) as HTMLElement;

			// dispatch directly rather than via fireEvent (which wraps in act() and flushes renders)
			// so the setState queued by touchstart is still pending - a real first touchmove lands in
			// exactly that window, while the bound handler is still the closure from the pre-drag render
			track.dispatchEvent(touchEvent('touchstart', 500));
			expect(track).not.toHaveClass('ss__slideshow__track--dragging'); // re-render has not run yet

			const move = touchEvent('touchmove', 400);
			const notPrevented = track.dispatchEvent(move);
			expect(notPrevented).toBe(false); // prevented - page must not scroll even before the re-render
			expect(move.defaultPrevented).toBe(true);

			// let Preact's deferred render run - the drag tracked that same move, so scroll prevention
			// and the drag are never out of step
			await Promise.resolve();
			await Promise.resolve();
			expect(track).toHaveClass('ss__slideshow__track--dragging');
			expect(track.style.transform).toBe('translateX(-100px)');
		});

		it('stops autoplay once a drag starts, even after the drag ends', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} autoPlay={true} autoPlayInterval={1000} dragThreshold={50} />);
			const track = getTrack(rendered);

			touchStart(track, 500);
			jest.advanceTimersByTime(2000);

			// autoplay must not advance the slide while a drag is in progress
			expect(track).toHaveAttribute('aria-label', 'Slide group 0 of 5');

			touchMove(track, 495); // stay below the drag threshold
			touchEnd(track);

			jest.advanceTimersByTime(2000);

			// starting a drag cancels autoplay outright rather than pausing it
			expect(track).toHaveAttribute('aria-label', 'Slide group 0 of 5');
		});

		it('continues from the current on-screen position when a drag interrupts an in-flight transition', () => {
			// jsdom's getBoundingClientRect always returns zeros, so fake it to simulate a real
			// browser mid-transition: the track sits at -240px relative to its parent, while its
			// currentIndex-based resting position would be 0px.
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} dragThreshold={50} />);
			const track = getTrack(rendered) as HTMLElement;
			const container = track.parentElement as HTMLElement;

			const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
			HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
				if (this === track) return { left: -240 } as DOMRect;
				if (this === container) return { left: 0 } as DOMRect;
				return originalGetBoundingClientRect.call(this);
			};

			try {
				touchStart(track, 300);

				// Must pick up from the mocked mid-transition position, not jump to the
				// currentIndex-based resting position that killing the transition would snap to.
				expect(track.style.transform).toBe('translateX(-240px)');
			} finally {
				HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
			}
		});

		it('starts dragging on primary (left) mouse button', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const track = getTrack(rendered);

			fireEvent.mouseDown(track, { button: 0, clientX: 100 });

			expect(track).toHaveClass('ss__slideshow__track--dragging');
		});

		it('does not start dragging on right-click (non-primary button)', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const track = getTrack(rendered);

			fireEvent.mouseDown(track, { button: 2, clientX: 100 });

			expect(track).not.toHaveClass('ss__slideshow__track--dragging');
		});

		it('starts a drag from the gap between slides, where the pointer hits the container rather than the track', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const container = rendered.container.querySelector('.ss__slideshow__container')!;
			const track = getTrack(rendered);

			fireEvent.mouseDown(container, { button: 0, clientX: 300 });
			expect(track).toHaveClass('ss__slideshow__track--dragging');

			fireEvent.mouseMove(document, { clientX: 100 });
			fireEvent.mouseUp(document, { clientX: 100 });

			expect(track).toHaveAttribute('aria-label', 'Slide group 1 of 5');
		});

		it('commits a long mouse drag across multiple slides', () => {
			const rendered = render(<Slideshow {...defaultProps} slidesToShow={2} />);
			const container = rendered.container.querySelector('.ss__slideshow__container')!;
			const track = getTrack(rendered);

			// narrower than the stubbed 1000px so a slide is 200px wide
			Object.defineProperty(container, 'offsetWidth', { value: 400, configurable: true });

			expect(track).toHaveAttribute('aria-label', 'Slide group 0 of 5');

			// Drag left by two slide widths
			fireEvent.mouseDown(track, { button: 0, clientX: 500 });
			fireEvent.mouseMove(document, { clientX: 100 });
			fireEvent.mouseUp(document, { clientX: 100 });

			expect(track).toHaveAttribute('aria-label', 'Slide group 2 of 5');
		});
	});

	describe('Auto-play Functionality', () => {
		it('does not auto-play by default', () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 2 };

			const rendered = render(<Slideshow {...args} />);

			// Fast-forward time
			jest.advanceTimersByTime(5000);

			// Should not throw errors
			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});

		it('auto-plays when enabled', async () => {
			const args: SlideshowProps = {
				...defaultProps,
				autoPlay: true,
				autoPlayInterval: 1000,
				slidesToShow: 2,
			};

			const rendered = render(<Slideshow {...args} />);

			// Fast-forward past interval
			jest.advanceTimersByTime(1000);

			// Should not throw errors
			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});

		it('pauses on mouse enter', async () => {
			const args: SlideshowProps = {
				...defaultProps,
				autoPlay: true,
				autoPlayInterval: 1000,
				slidesToShow: 2,
			};

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');

			// Hover over slideshow
			await user.hover(slideshow);

			// Fast-forward time
			jest.advanceTimersByTime(2000);

			// Should not throw errors
			expect(slideshow).toBeInTheDocument();
		});
	});

	describe('Clickable Images', () => {
		// jsdom reports offsetWidth as 0, which collapses the navigation threshold to 0 and
		// makes every drag gesture count as a navigating drag - stub a real width so the
		// click-suppression threshold reflects realistic slide geometry.
		let offsetWidthDescriptor: PropertyDescriptor | undefined;

		beforeEach(() => {
			offsetWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
			Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
				configurable: true,
				get() {
					return 1000;
				},
			});
		});

		afterEach(() => {
			if (offsetWidthDescriptor) {
				Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidthDescriptor);
			}
		});

		it('calls onClick handler when image is clicked', async () => {
			const mockOnClick = jest.fn();
			const clickableImage: SlideshowSlide = {
				src: 'test.jpg',
				alt: 'Test Image',
				onClick: mockOnClick,
			};

			const args: SlideshowProps = {
				...defaultProps,
				slides: [clickableImage],
				slidesToShow: 1,
			};

			const rendered = render(<Slideshow {...args} />);

			const clickableSlide = rendered.container.querySelector('.ss__slideshow__slide--clickable');
			if (clickableSlide) {
				await user.click(clickableSlide);
				expect(mockOnClick).toHaveBeenCalled();
			}
		});

		it('does not trigger slide onClick after a drag (suppresses the trailing click)', () => {
			const mockOnClick = jest.fn();
			const args: SlideshowProps = {
				...defaultProps,
				// Multiple slides so dragging is enabled (touchDragging stays on).
				slides: [{ src: 'a.jpg', onClick: mockOnClick }, { src: 'b.jpg' }, { src: 'c.jpg' }],
				slidesToShow: 1,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const clickableSlide = rendered.container.querySelector('.ss__slideshow__slide--clickable') as HTMLElement;

			// Simulate a mouse drag: press, move past the threshold, release.
			fireEvent.mouseDown(track, { clientX: 100 });
			fireEvent.mouseMove(document, { clientX: 200 });
			fireEvent.mouseUp(document);

			// The browser fires a click after the drag's mouseup — it must NOT invoke the slide handler.
			fireEvent.click(clickableSlide);
			expect(mockOnClick).not.toHaveBeenCalled();
		});

		it('still triggers slide onClick for a press with no movement', () => {
			const mockOnClick = jest.fn();
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ src: 'a.jpg', onClick: mockOnClick }, { src: 'b.jpg' }, { src: 'c.jpg' }],
				slidesToShow: 1,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const clickableSlide = rendered.container.querySelector('.ss__slideshow__slide--clickable') as HTMLElement;

			// A press with no movement is a genuine click.
			fireEvent.mouseDown(track, { clientX: 100 });
			fireEvent.mouseUp(document);
			fireEvent.click(clickableSlide);
			expect(mockOnClick).toHaveBeenCalledTimes(1);
		});

		it('stops the trailing click from reaching content slides with their own onClick', () => {
			const contentOnClick = jest.fn();
			const args: SlideshowProps = {
				...defaultProps,
				slides: [
					{ content: <div className="custom-card" onClick={contentOnClick} /> },
					{ content: <div className="custom-card" /> },
					{ content: <div className="custom-card" /> },
				],
				slidesToShow: 1,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const card = rendered.container.querySelector('.custom-card') as HTMLElement;

			fireEvent.mouseDown(track, { button: 0, clientX: 100 });
			fireEvent.mouseMove(document, { clientX: 200 });
			fireEvent.mouseUp(document);
			fireEvent.click(card);
			expect(contentOnClick).not.toHaveBeenCalled();

			// a genuine click afterwards still reaches the content handler
			fireEvent.mouseDown(track, { button: 0, clientX: 100 });
			fireEvent.mouseUp(document);
			fireEvent.click(card);
			expect(contentOnClick).toHaveBeenCalledTimes(1);
		});

		it('respects a custom dragClickThreshold', () => {
			const mockOnClick = jest.fn();
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ src: 'a.jpg', onClick: mockOnClick }, { src: 'b.jpg' }, { src: 'c.jpg' }],
				slidesToShow: 1,
				dragClickThreshold: 20,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const clickableSlide = rendered.container.querySelector('.ss__slideshow__slide--clickable') as HTMLElement;

			// 10px of movement is below the custom 20px threshold, so this still counts as a click.
			fireEvent.mouseDown(track, { clientX: 100 });
			fireEvent.mouseMove(document, { clientX: 110 });
			fireEvent.mouseUp(document);
			fireEvent.click(clickableSlide);
			expect(mockOnClick).toHaveBeenCalledTimes(1);
		});

		it('suppresses the trailing click when a drag is small enough to navigate but below dragClickThreshold', () => {
			const mockOnClick = jest.fn();
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ src: 'a.jpg', onClick: mockOnClick }, { src: 'b.jpg' }, { src: 'c.jpg' }],
				slidesToShow: 1,
				// dragThreshold (5) is much smaller than the default dragClickThreshold (10), so a
				// 6px drag clears the navigation threshold while staying under the click threshold.
				dragThreshold: 5,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const clickableSlide = rendered.container.querySelector('.ss__slideshow__slide--clickable') as HTMLElement;

			fireEvent.mouseDown(track, { clientX: 200 });
			fireEvent.mouseMove(document, { clientX: 194 });
			fireEvent.mouseUp(document);

			// The drag was large enough to navigate, so the trailing click must not also fire onClick.
			fireEvent.click(clickableSlide);
			expect(mockOnClick).not.toHaveBeenCalled();
		});

		it('does not double-navigate when the mouse is released over the track', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ src: 'a.jpg' }, { src: 'b.jpg' }, { src: 'c.jpg' }, { src: 'd.jpg' }],
				slidesToShow: 1,
				dragThreshold: 5,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;

			fireEvent.mouseDown(track, { clientX: 200 });
			fireEvent.mouseMove(document, { clientX: 150 });
			// Releasing over the track lets the mouseup bubble through both the track's own
			// handler and the document-level handler added while dragging - it must still
			// only advance the slide index once, not twice.
			fireEvent.mouseUp(track, { clientX: 150 });

			expect(track).toHaveAttribute('aria-label', 'Slide group 1 of 4');
		});

		it('navigates when the mouse is released outside the track (e.g. a fast swipe past the edge)', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ src: 'a.jpg' }, { src: 'b.jpg' }, { src: 'c.jpg' }, { src: 'd.jpg' }],
				slidesToShow: 1,
				dragThreshold: 5,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;

			fireEvent.mouseDown(track, { clientX: 200 });
			// A drag that ends with the cursor off the track only reaches the document-level
			// mouseup listener (never the track's own handler), so this exercises that path in
			// isolation - it must still see the final position, not the one from mousedown.
			fireEvent.mouseMove(document, { clientX: 150 });
			fireEvent.mouseUp(document, { clientX: 150 });

			expect(track).toHaveAttribute('aria-label', 'Slide group 1 of 4');
		});

		it('mixes clickable and non-clickable images', () => {
			const mixedImages = ['regular-image.jpg', { src: 'clickable.jpg', onClick: jest.fn() }, 'another-regular.jpg'];

			const args: SlideshowProps = {
				...defaultProps,
				slides: mixedImages,
				slidesToShow: 3,
			};

			const rendered = render(<Slideshow {...args} />);

			const imgElements = rendered.container.querySelectorAll('img');
			expect(imgElements).toHaveLength(3);
		});

		it('fires onClick for a touch tap followed by the compatibility mouse events', async () => {
			const mockOnClick = jest.fn();
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ src: 'a.jpg', onClick: mockOnClick }, { src: 'b.jpg' }, { src: 'c.jpg' }],
				slidesToShow: 1,
			};

			const rendered = render(<Slideshow {...args} />);
			const track = rendered.container.querySelector('.ss__slideshow__track') as HTMLElement;
			const clickableSlide = rendered.container.querySelector('.ss__slideshow__slide--clickable') as HTMLElement;
			const isDragging = () => track.classList.contains('ss__slideshow__track--dragging');

			const microtasks = async () => {
				await Promise.resolve();
				await Promise.resolve();
			};
			// lets Preact's after-paint queue (rAF + setTimeout) run any pending effects
			const nextFrame = async () => {
				jest.advanceTimersByTime(100);
				await microtasks();
			};
			const rawTouch = (type: string, clientX: number) => {
				const event = new Event(type, { bubbles: true, cancelable: true });
				Object.defineProperty(event, 'touches', { value: [{ clientX }] });
				return event;
			};
			const rawMouse = (type: string) => new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 100 });

			// finger down, resting on the screen for at least a frame
			track.dispatchEvent(rawTouch('touchstart', 100));
			await microtasks();
			expect(isDragging()).toBe(true);
			await nextFrame();

			// finger up; the browser waits before synthesizing the compatibility mouse events
			track.dispatchEvent(new Event('touchend', { bubbles: true, cancelable: true }));
			await microtasks();
			expect(isDragging()).toBe(false);
			await nextFrame();

			// compatibility mousedown -> mouseup -> click arrive back to back, no frame in between
			clickableSlide.dispatchEvent(rawMouse('mousedown'));
			await microtasks();
			clickableSlide.dispatchEvent(rawMouse('mouseup'));
			await microtasks();
			clickableSlide.dispatchEvent(rawMouse('click'));
			await microtasks();

			expect(mockOnClick).toHaveBeenCalledTimes(1);
			// the drag must have ended too - otherwise the track stays flagged as dragging until some
			// unrelated mouseup elsewhere on the page
			expect(isDragging()).toBe(false);
		});
	});

	describe('JSX Content Support', () => {
		it('renders JSX elements as slides', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockJSXImages,
				slidesToShow: 2,
			};

			const rendered = render(<Slideshow {...args} />);

			expect(rendered.getByText('Custom Slide 1')).toBeInTheDocument();
			expect(rendered.getByText('Custom Slide 2')).toBeInTheDocument();
		});

		it('mixes JSX and image content', () => {
			const mixedContent = ['image1.jpg', { content: <div key="jsx1">JSX Content</div> }, { src: 'image2.jpg', alt: 'Image 2' }];

			const args: SlideshowProps = {
				...defaultProps,
				slides: mixedContent,
				slidesToShow: 3,
			};

			const rendered = render(<Slideshow {...args} />);

			expect(rendered.getByText('JSX Content')).toBeInTheDocument();
			expect(rendered.getAllByRole('img')).toHaveLength(2);
		});

		it('applies content modifier class to JSX slides', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: [{ content: <div key="jsx">JSX Content</div> }],
				slidesToShow: 1,
			};

			const rendered = render(<Slideshow {...args} />);

			const contentSlide = rendered.container.querySelector('.ss__slideshow__slide--content');
			expect(contentSlide).toBeInTheDocument();
		});
	});

	describe('Accessibility', () => {
		it('provides keyboard navigation instructions', () => {
			const rendered = render(<Slideshow {...defaultProps} />);

			const instructions = rendered.queryByText(/use arrow keys/i);
			if (instructions) {
				expect(instructions).toHaveClass('ss__slideshow__sr-only');
			}
		});

		it('sets proper ARIA attributes', () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 2 };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toHaveAttribute('aria-roledescription', 'slideshow');
		});

		it('sets tabIndex correctly for keyboard navigation', () => {
			const args: SlideshowProps = { ...defaultProps, slidesToShow: 2 };

			const rendered = render(<Slideshow {...args} />);

			const slideshow = rendered.getByRole('region');
			expect(slideshow).toHaveAttribute('tabIndex', '0');
		});
	});

	describe('Alt Text', () => {
		it('uses individual image alt text', () => {
			const imagesWithAlt: SlideshowSlide[] = [
				{ src: 'img1.jpg', alt: 'Custom Alt 1' },
				{ src: 'img2.jpg', alt: 'Custom Alt 2' },
			];

			const args: SlideshowProps = {
				...defaultProps,
				slides: imagesWithAlt,
				slidesToShow: 2,
			};

			const rendered = render(<Slideshow {...args} />);

			expect(rendered.getByAltText('Custom Alt 1')).toBeInTheDocument();
			expect(rendered.getByAltText('Custom Alt 2')).toBeInTheDocument();
		});

		it('generates default alt text', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages.slice(0, 2),
				slidesToShow: 2,
			};
			const rendered = render(<Slideshow {...args} />);

			// Should generate some alt text
			const images = rendered.container.querySelectorAll('img');
			images.forEach((img) => {
				expect(img).toHaveAttribute('alt');
			});
		});
	});

	describe('Gap Property', () => {
		it('applies default gap', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slidesToShow: 3,
			};
			const rendered = render(<Slideshow {...args} />);
			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});

		it('applies custom gap value', () => {
			const args: SlideshowProps = {
				...defaultProps,
				gap: 25,
				slidesToShow: 3,
			};
			const rendered = render(<Slideshow {...args} />);
			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});

		it('handles zero gap', () => {
			const args: SlideshowProps = {
				...defaultProps,
				gap: 0,
				slidesToShow: 3,
			};
			const rendered = render(<Slideshow {...args} />);
			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});
	});

	describe('Slide Groups Calculation', () => {
		it('calculates correct slide groups for pagination', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages.slice(0, 8), // 8 images
				slidesToShow: 3,
				slidesToMove: 2,
				showPagination: true,
			};

			const rendered = render(<Slideshow {...args} />);
			const pagination = rendered.queryByRole('tablist');
			if (pagination) {
				const dots = rendered.container.querySelectorAll('.ss__slideshow__dot');
				// Should have correct number of pagination dots
				expect(dots.length).toBeGreaterThan(0);
			}
		});

		it('handles edge case with exact slide divisions', () => {
			const args: SlideshowProps = {
				...defaultProps,
				slides: mockImages.slice(0, 6), // 6 images
				slidesToShow: 2,
				slidesToMove: 2,
				showPagination: true,
			};

			const rendered = render(<Slideshow {...args} />);
			const slideshow = rendered.getByRole('region');
			expect(slideshow).toBeInTheDocument();
		});
	});

	it('can disable styling', () => {
		const rendered = render(<Slideshow {...defaultProps} disableStyles={true} />);
		const elem = rendered.container.querySelector('.ss__slideshow');
		expect(elem?.classList.length).toBe(1);
	});

	it('renders with classname', () => {
		const className = 'classy';
		const rendered = render(<Slideshow {...defaultProps} className={className} />);
		const elem = rendered.container.querySelector('.ss__slideshow');

		expect(elem).toBeInTheDocument();
		expect(elem).toHaveClass(className);
	});

	it('is themeable with ThemeProvider', () => {
		const theme = {
			components: {
				slideshow: {
					className: 'themed',
				},
			},
		};

		const rendered = render(
			<ThemeProvider theme={theme}>
				<Slideshow {...defaultProps} />
			</ThemeProvider>
		);

		const elem: HTMLInputElement = rendered.container.querySelector('.ss__slideshow')!;
		expect(elem).toBeInTheDocument();
		expect(elem).toHaveClass(theme.components.slideshow.className);
	});

	it('is themeable with theme prop', () => {
		const theme = {
			components: {
				slideshow: {
					className: 'themed',
				},
			},
		};

		const rendered = render(<Slideshow {...defaultProps} theme={theme} />);
		const elem = rendered.container.querySelector('.ss__slideshow')!;
		expect(elem).toBeInTheDocument();
		expect(elem).toHaveClass(theme.components.slideshow.className);
	});

	it('is themeable with theme prop overrides ThemeProvider', () => {
		const componentTheme = {
			components: {
				slideshow: {
					className: 'one',
				},
			},
		};

		const theme = {
			components: {
				slideshow: {
					className: 'two',
				},
			},
		};

		const rendered = render(
			<ThemeProvider theme={theme}>
				<Slideshow {...defaultProps} theme={componentTheme} />
			</ThemeProvider>
		);
		const elem = rendered.container.querySelector('.ss__slideshow');
		expect(elem).toBeInTheDocument();
		expect(elem).toHaveClass(componentTheme.components.slideshow.className);
		expect(elem).not.toHaveClass(theme.components.slideshow.className);
	});
});
