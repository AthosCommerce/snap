import { h } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { css } from '@emotion/react';
import classnames from 'classnames';
import { observer } from 'mobx-react-lite';
import { Theme, useTheme, CacheProvider, useTreePath } from '../../../providers';
import { ComponentProps, StyleScript } from '../../../types';
import { mergeProps, mergeStyles, defined } from '../../../utilities';
import { Image, ImageProps } from '../../Atoms/Image';
import { Button, ButtonProps } from '../../Atoms/Button';
import { Lang, useLang, useCustomComponentOverride } from '../../../hooks';
import deepmerge from 'deepmerge';
import { LangAttributes } from '../../../hooks/useLang';

const defaultStyles: StyleScript<SlideshowProps> = ({ theme, slidesToShow = 1, slideWidth, gap = 16, overlayNavigation = false, showNavigation }) => {
	return css({
		position: 'relative',
		overflow: 'hidden',

		'.ss__slideshow__container': {
			position: 'relative',
			width: `calc(100% - ${overlayNavigation || !showNavigation ? 0 : 60}px)`,
			margin: 'auto',
			overflow: 'hidden',
			touchAction: 'pan-y pinch-zoom',
		},

		'.ss__slideshow__track': {
			display: 'flex',
			width: `100%`,
			transition: 'transform 0.3s ease-in-out',
			// keep the track on its own compositor layer at all times; otherwise Chrome promotes it
			// when a transform transition starts and demotes it when it ends, re-rasterizing the
			// (scaled) slide content each time, which reads as every image flickering
			willChange: 'transform',

			// Disable transition during dragging
			'&.ss__slideshow__track--dragging': {
				transition: 'none',
			},

			// Center slides when there are fewer than slidesPerView
			'&.ss__slideshow__track--centered': {
				justifyContent: 'center',
			},
		},

		'.ss__slideshow__slide': {
			...(slideWidth
				? {
						maxWidth: `${slideWidth}px`,
						minWidth: `${slideWidth}px`,
				  }
				: {
						maxWidth: `calc((100% - ${slidesToShow * gap}px) / ${slidesToShow})`,
						minWidth: `calc((100% - ${slidesToShow * gap}px) / ${slidesToShow})`,
				  }),
			marginLeft: `calc(${gap}px / 2)`,
			marginRight: `calc(${gap}px / 2)`,
			position: 'relative',
			// Prevent text selection during drag
			userSelect: 'none',

			img: {
				width: '100%',
				height: '100%',
				objectFit: 'cover',
				display: 'block',
				// pointer-events:none isn't fully reliable for blocking native image drag
				// this plus draggable={false} below covers all browsers
				pointerEvents: 'none',
				WebkitUserDrag: 'none',
			},
		},

		'.ss__slideshow__slide--content': {
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',

			'> *': {
				width: '100%',
			},
		},

		'.ss__slideshow__slide--clickable': {
			cursor: 'pointer',

			'&:focus-visible': {
				outline: '2px solid #005fcc',
				outlineOffset: '2px',
			},
		},

		'.ss__slideshow__navigation': {
			position: 'absolute',
			top: '50%',
			transform: 'translateY(-50%)',
			zIndex: 10,

			'.ss__button': {
				border: 'none',
				width: '10px',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				cursor: 'pointer',

				// Button renders a div unless native, so `:disabled` alone never matches
				'&:disabled, &.ss__button--disabled': {
					cursor: 'not-allowed',
				},

				'&:focus-visible': {
					outline: '2px solid #005fcc',
					outlineOffset: '2px',
				},
			},

			'&--prev': {
				left: `${overlayNavigation ? 10 : 0}px`,
			},

			'&--next': {
				right: `${overlayNavigation ? 10 : 0}px`,
			},
		},

		'.ss__slideshow__pagination': {
			position: 'relative',
			margin: '10px auto',
			width: '100%',
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			gap: '8px',

			'.ss__slideshow__dot': {
				width: '8px',
				height: '8px',
				borderRadius: '50%',
				background: '#000',
				opacity: '.2',
				border: 'none',
				cursor: 'pointer',
				padding: 0,
				'&.ss__slideshow__dot--active': {
					opacity: '0.8',
					background: theme?.variables?.colors?.primary || '#000',
				},
				'&:focus-visible': {
					outline: '-webkit-focus-ring-color auto 1px !important',
				},
			},
		},

		'.ss__slideshow__sr-only': {
			position: 'absolute',
			width: '1px',
			height: '1px',
			padding: 0,
			margin: '-1px',
			overflow: 'hidden',
			clip: 'rect(0, 0, 0, 0)',
			whiteSpace: 'nowrap',
			border: 0,
		},
	});
};

export const Slideshow = observer((properties: SlideshowProps) => {
	const globalTheme: Theme = useTheme();
	const globalTreePath = useTreePath();

	const defaultProps: Partial<SlideshowProps> = {
		treePath: globalTreePath,
		fallbackImage: '//cdn.athoscommerce.net/snap/images/fallback.png',
		autoPlay: false,
		autoPlayInterval: 3000,
		showNavigation: true,
		showPagination: true,
		centerInsufficientSlides: true,
		slidesToShow: properties.slideWidth ? undefined : 4,
		slidesToMove: 1,
		startIndex: 0,
		gap: 10,
		ariaLabel: 'slideshow',
		touchDragging: true,
		dragThreshold: 50,
		dragClickThreshold: 10,
	};

	const props = mergeProps('slideshow', globalTheme, defaultProps, properties);

	const {
		className,
		slides,
		fallbackImage,
		autoPlay,
		autoPlayInterval,
		showNavigation,
		showPagination,
		loop,
		alwaysShowNavigation,
		slidesToShow,
		slideImageAlt,
		centerInsufficientSlides,
		ariaLabel,
		ariaLabelledBy,
		disableStyles,
		slideWidth,
		startIndex,
		gap,
		treePath,
		overlayNavigation,
		dragThreshold,
		dragClickThreshold,
	} = props;

	const { overrideElement, shouldRenderDefault } = useCustomComponentOverride('slideshow', props);

	if (!shouldRenderDefault) {
		return overrideElement;
	}

	let touchDragging = props.touchDragging;

	const subProps: SlideshowSubProps = {
		Image: {
			// default props
			fallback: fallbackImage,
			// images are draggable by default in every browser
			// a native image drag can hijack our custom drag and eat the mouseup
			draggable: false,
			// inherited props
			...defined({
				disableStyles,
			}),
			theme: props.theme,
			treePath,
		},
		NextButton: {
			// default props
			backgroundColor: overlayNavigation ? 'rgba(255, 255, 255, 0.9)' : undefined,
			name: 'next',
			// inherited props
			...defined({
				disableStyles,
			}),
			theme: props.theme,
			treePath,
		},
		PrevButton: {
			// default props
			backgroundColor: overlayNavigation ? 'rgba(255, 255, 255, 0.9)' : undefined,
			name: 'prev',
			// inherited props
			...defined({
				disableStyles,
			}),
			theme: props.theme,
			treePath,
		},
		PauseButton: {
			// default props
			name: 'pause',
			// inherited props
			...defined({
				disableStyles,
			}),
			theme: props.theme,
			treePath,
		},
		PaginationButton: {
			// default props
			name: 'pagination',
			// inherited props
			...defined({
				disableStyles,
			}),
			theme: props.theme,
			treePath,
		},
		PaginationCurrentButton: {
			// default props
			name: 'pagination-current',
			// inherited props
			...defined({
				disableStyles,
			}),
			theme: props.theme,
			treePath,
		},
	};

	//fallback in case 0 slidesToMove is passed
	let slidesToMove = props.slidesToMove;
	if (!slidesToMove) {
		slidesToMove = 1;
	}

	const [currentIndex, setCurrentIndex] = useState(startIndex ?? 0);
	const [isPlaying, setIsPlaying] = useState(autoPlay);
	const [containerWidth, setContainerWidth] = useState(0);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const slideshowRef = useRef<HTMLDivElement>(null);
	const trackRef = useRef<HTMLDivElement>(null);
	// Tracks whether the pointer moved during the current press. The browser fires a `click`
	// after a drag's `mouseup`, by which point `isDragging` state has already been reset — so a
	// swipe would otherwise be treated as a click (e.g. opening a lightbox). This synchronous ref
	// lets `handleContainerClickCapture` and `handleSlideClick` suppress that trailing click.
	const hasDraggedRef = useRef(false);

	// Track container width for slideWidth-based visible slide calculation
	useEffect(() => {
		const container = trackRef.current?.parentElement;
		if (!container) return;

		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				setContainerWidth(entry.contentRect.width);
			}
		});
		observer.observe(container);
		setContainerWidth(container.offsetWidth);

		return () => observer.disconnect();
	}, []);

	// Touch/Drag state
	const [isDragging, setIsDragging] = useState(false);
	// mirrors `isDragging` state - the state drives renders (the dragging class, the transform,
	// the autoplay effect), but the drag handlers below run through refs and can fire before
	// the re-render that follows a setState (e.g. a tap's synthetic mouseup), so they read
	// this ref instead. always update both via `setDragging`.
	const isDraggingRef = useRef(false);
	const setDragging = (value: boolean) => {
		isDraggingRef.current = value;
		setIsDragging(value);
	};
	const startXRef = useRef(0);
	const currentXRef = useRef(0);
	const [dragOffset, setDragOffset] = useState(0);
	// the track's on-screen translateX (px) captured when the current drag began
	// starting a drag turns off the CSS transition immediately
	// without this, interrupting an in-flight transition would snap the track to its target
	// null means there's no drag in progress
	const dragBaseTranslatePxRef = useRef<number | null>(null);

	// Normalize slides to SlideshowSlide format
	const normalizedSlides: SlideshowSlide[] = slides.map((slide, index) => {
		if (typeof slide === 'string') {
			// String URL
			return { src: slide };
		} else if (slide && typeof slide === 'object' && 'props' in slide && 'type' in slide) {
			// This is a JSX element (has props and type properties)
			return {
				content: slide as JSX.Element,
				alt: `Slide ${index + 1}`,
			};
		} else if (slide && typeof slide === 'object') {
			// This is already a SlideshowSlide object
			return slide as SlideshowSlide;
		} else {
			// Fallback for any other type
			return {
				content: slide as JSX.Element,
				alt: `Slide ${index + 1}`,
			};
		}
	});

	// slide calculations
	const totalSlides = normalizedSlides.length;
	// When slideWidth is provided, compute how many slides fit in the container;
	// otherwise fall back to the slidesToShow prop.
	// Each slide takes (slideWidth + gap) pixels - a half gap of margin on each side. The last
	// slide's trailing half gap needn't be on screen, and a slide cut off by at most a quarter of
	// its width still counts, so the final step to the track's end is never a few-pixel nudge.
	const slideStepPx = (slideWidth ?? 0) + (gap ?? 0);
	const computedSlidesToShow =
		slideWidth && containerWidth > 0 ? Math.max(1, Math.floor((containerWidth + (gap ?? 0) / 2 + slideWidth / 4) / slideStepPx)) : slidesToShow ?? 4;
	const visibleSlides = Math.min(computedSlidesToShow, totalSlides);
	const maxIndex = Math.max(0, totalSlides - visibleSlides);

	// Navigate to startIndex when it changes (e.g. a consumer syncing the active slide to external
	// state), clamped to the valid range. Updates the index in place rather than remounting.
	// maxIndex must be a dependency: in slideWidth mode it is derived from the slidesToShow
	// fallback until the container is measured (after the first render), so the mount-time clamp
	// can land short and needs to re-run when the real value arrives. But once the requested
	// startIndex has been satisfied the effect must go inert, or every resize that shifts
	// maxIndex would yank the shopper back to startIndex mid-navigation.
	const appliedStartIndexRef = useRef<number | undefined>(undefined);
	useEffect(() => {
		const target = Math.max(0, startIndex ?? 0);
		if (appliedStartIndexRef.current === target) return;
		setCurrentIndex(Math.min(target, maxIndex));
		if (target <= maxIndex) {
			appliedStartIndexRef.current = target;
		}
	}, [startIndex, maxIndex]);

	// Calculate slide groups for pagination
	const slideGroups: number[] = [];
	for (let i = 0; i <= maxIndex; i += slidesToMove!) {
		slideGroups.push(i);
	}
	const totalDots = slideGroups.length;
	const currentDotIndex = slideGroups.findIndex((groupStart) => currentIndex >= groupStart && currentIndex < groupStart + slidesToMove!);

	// Auto-play functionality
	useEffect(() => {
		if (isPlaying && normalizedSlides.length > computedSlidesToShow && !isDragging) {
			intervalRef.current = setInterval(() => {
				setCurrentIndex((prevIndex) => {
					const nextIndex = prevIndex + slidesToMove!;
					if (loop) {
						return nextIndex > maxIndex ? 0 : nextIndex;
					} else {
						if (nextIndex >= maxIndex) {
							setIsPlaying(false);
							return maxIndex;
						}
						return nextIndex;
					}
				});
			}, autoPlayInterval);

			return () => {
				if (intervalRef.current) {
					clearInterval(intervalRef.current);
				}
			};
		} else {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		}
	}, [isPlaying, autoPlayInterval, normalizedSlides.length, computedSlidesToShow, slidesToMove, loop, maxIndex, isDragging]);

	// if all slides are visible, turn off touch dragging.
	if (totalSlides <= visibleSlides) {
		touchDragging = false;
	}

	// how far you need to drag before it counts as a navigation
	// smaller of dragThreshold and 30% of a slide's width
	const getNavigationThreshold = () => {
		const trackContainerWidth = trackRef.current?.parentElement?.offsetWidth || 0;
		const slideWidthPx = trackContainerWidth / visibleSlides;
		return Math.min(dragThreshold!, slideWidthPx * 0.3);
	};

	// Touch/Mouse event handlers for dragging
	const handleDragStart = (clientX: number) => {
		if (!touchDragging) return;

		// capture the track's actual current position, mid-transition or not
		// the track has no margin and fills its parent's width
		// so the gap between their left edges is exactly the current translateX in px
		dragBaseTranslatePxRef.current = null;
		if (trackRef.current?.parentElement) {
			dragBaseTranslatePxRef.current = trackRef.current.getBoundingClientRect().left - trackRef.current.parentElement.getBoundingClientRect().left;
		}

		hasDraggedRef.current = false;
		setIsPlaying(false);
		setDragging(true);
		// a previous drag's mouseup may never have arrived (e.g. a native image drag hijacked it)
		// that would leave dragOffset stuck from that aborted drag
		// reset it so this drag always starts clean, not stacked on stale movement
		setDragOffset(0);
		startXRef.current = clientX;
		currentXRef.current = clientX;

		// Pause autoplay during drag
		if (intervalRef.current) {
			clearInterval(intervalRef.current);
		}
	};

	const handleDragMove = (clientX: number) => {
		if (!isDraggingRef.current || !touchDragging) return;

		currentXRef.current = clientX;
		const diff = clientX - startXRef.current;
		// past a few pixels this counts as a drag, not a click
		// flags it so the trailing click after mouseup doesn't fire onClick
		// clamped to the nav threshold so a drag big enough to navigate is always flagged
		if (Math.abs(diff) > Math.min(dragClickThreshold!, getNavigationThreshold())) {
			hasDraggedRef.current = true;
		}
		setDragOffset(diff);
	};

	const handleDragEnd = () => {
		if (!isDraggingRef.current || !touchDragging) return;
		const diff = currentXRef.current - startXRef.current;
		const threshold = getNavigationThreshold();
		const slideWidthPx = (trackRef.current?.parentElement?.offsetWidth || 0) / visibleSlides;

		if (Math.abs(diff) > threshold) {
			const slidesDragged = slideWidthPx > 0 ? Math.round(Math.abs(diff) / slideWidthPx) : 0;
			if (slidesDragged > slidesToMove!) {
				// long drags land on the slide group they were dragged to instead of snapping back
				setCurrentIndex((prevIndex) => {
					const newIndex = diff > 0 ? prevIndex - slidesDragged : prevIndex + slidesDragged;
					return Math.max(0, Math.min(maxIndex, newIndex));
				});
			} else if (diff > 0 && (loop || currentIndex > 0)) {
				// Dragged right - go to previous
				goToPrevious();
			} else if (diff < 0 && (loop || currentIndex < maxIndex)) {
				// Dragged left - go to next
				goToNext();
			}
		}

		setDragging(false);
		setDragOffset(0);
		dragBaseTranslatePxRef.current = null;

		// Resume autoplay if it was playing
		if (isPlaying && normalizedSlides.length > computedSlidesToShow) {
			intervalRef.current = setInterval(() => {
				setCurrentIndex((prevIndex) => {
					const nextIndex = prevIndex + slidesToMove!;
					if (loop) {
						return nextIndex > maxIndex ? 0 : nextIndex;
					} else {
						if (nextIndex >= maxIndex) {
							setIsPlaying(false);
							return maxIndex;
						}
						return nextIndex;
					}
				});
			}, autoPlayInterval);
		}
	};

	// document listeners are bound once per drag, so they call the latest handlers through refs
	const dragMoveRef = useRef(handleDragMove);
	const dragEndRef = useRef(handleDragEnd);
	dragMoveRef.current = handleDragMove;
	dragEndRef.current = handleDragEnd;
	const removeMouseListenersRef = useRef<(() => void) | null>(null);

	const handleMouseDown = (event: MouseEvent) => {
		// only the primary (left) button starts a drag; right/middle clicks keep their default behaviour
		if (event.button !== 0) return;
		event.preventDefault();
		handleDragStart(event.clientX);

		// bound here rather than in an effect - a tap's synthetic mouseup fires before effects run
		const onMouseMove = (e: MouseEvent) => dragMoveRef.current(e.clientX);
		const onMouseUp = () => {
			removeMouseListenersRef.current?.();
			dragEndRef.current();
		};
		removeMouseListenersRef.current?.();
		removeMouseListenersRef.current = () => {
			document.removeEventListener('mousemove', onMouseMove);
			document.removeEventListener('mouseup', onMouseUp);
			removeMouseListenersRef.current = null;
		};
		document.addEventListener('mousemove', onMouseMove);
		document.addEventListener('mouseup', onMouseUp);
	};

	// clean up if unmounted mid-drag
	useEffect(() => () => removeMouseListenersRef.current?.(), []);

	// Pause autoplay on hover or focus
	const handleMouseEnter = () => {
		if (isPlaying && intervalRef.current && !isDragging) {
			clearInterval(intervalRef.current);
		}
	};

	const handleMouseLeave = () => {
		if (isPlaying && normalizedSlides.length > computedSlidesToShow && !isDragging) {
			intervalRef.current = setInterval(() => {
				setCurrentIndex((prevIndex) => {
					const nextIndex = prevIndex + slidesToMove!;
					if (loop) {
						return nextIndex > maxIndex ? 0 : nextIndex;
					} else {
						if (nextIndex >= maxIndex) {
							setIsPlaying(false);
							return maxIndex;
						}
						return nextIndex;
					}
				});
			}, autoPlayInterval);
		}
	};

	// The browser fires a click after a drag's mouseup/touchend. Catch it in the capture phase on
	// the container so it never reaches slide content that carries its own onClick (e.g. product
	// cards that open a quickview) — those handlers can't know a drag just happened.
	const handleContainerClickCapture = (event: MouseEvent) => {
		if (!hasDraggedRef.current) return;
		hasDraggedRef.current = false;
		event.stopPropagation();
		event.preventDefault();
	};

	// Handle image click
	const handleSlideClick = (slide: SlideshowSlide, index: number) => {
		if (slide.onClick && !isDragging && !hasDraggedRef.current) {
			slide.onClick(slide, index);
		}
	};

	// Handle image keyboard interaction
	const handleSlideKeyDown = (event: KeyboardEvent, slide: SlideshowSlide, index: number) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();

			if (slide.onClick && !isDragging) {
				slide.onClick(slide, index);
			}
		}
	};

	// Keyboard navigation
	const handleKeyDown = (event: KeyboardEvent) => {
		switch (event.key) {
			case 'ArrowLeft':
				event.preventDefault();
				goToPrevious();
				break;
			case 'ArrowRight':
				event.preventDefault();
				goToNext();
				break;
			case 'Home':
				event.preventDefault();
				setCurrentIndex(0);
				break;
			case 'End':
				event.preventDefault();
				setCurrentIndex(maxIndex);
				break;
			case ' ':
			case 'Spacebar':
				event.preventDefault();
				togglePlayPause();
				break;
			case 'Escape':
				event.preventDefault();
				setIsPlaying(false);
				break;
		}
	};

	const goToPrevious = () => {
		setCurrentIndex((prevIndex) => {
			let newIndex;
			if (loop) {
				newIndex = prevIndex - slidesToMove! < 0 ? maxIndex : prevIndex - slidesToMove!;
			} else {
				newIndex = Math.max(0, prevIndex - slidesToMove!);
			}
			return newIndex;
		});
	};

	const goToNext = () => {
		setCurrentIndex((prevIndex) => {
			let newIndex;
			if (loop) {
				newIndex = prevIndex + slidesToMove! > maxIndex ? 0 : prevIndex + slidesToMove!;
			} else {
				newIndex = Math.min(maxIndex, prevIndex + slidesToMove!);
			}
			return newIndex;
		});
	};

	const goToSlide = (dotIndex: number) => {
		const targetIndex = slideGroups[dotIndex] || 0;
		setCurrentIndex(targetIndex);
	};

	const togglePlayPause = () => {
		setIsPlaying(!isPlaying);
	};

	const styling = mergeStyles<SlideshowProps>(props, defaultStyles);

	// Don't render if no slides
	if (!normalizedSlides || normalizedSlides.length === 0) {
		return <></>;
	}

	// Simplified transform calculation
	let translateX: number;
	let translateUnit: 'px' | '%';

	if (isDragging && dragBaseTranslatePxRef.current !== null) {
		// while dragging, move from the position captured in handleDragStart
		// not from currentIndex, so an interrupted transition continues smoothly
		translateX = dragBaseTranslatePxRef.current + dragOffset;
		translateUnit = 'px';
	} else if (slideWidth) {
		// Fixed-width mode: translate by pixel amounts (slideWidth + gap per slide)
		// the container rarely fits a whole number of steps, so the last step lands exactly on the
		// track's end (minus the last slide's trailing half gap) rather than a full step past it
		const maxTranslatePx = Math.max(0, totalSlides * slideStepPx - (gap ?? 0) / 2 - containerWidth);
		translateX = -(containerWidth > 0 && maxIndex > 0 && currentIndex >= maxIndex ? maxTranslatePx : currentIndex * slideStepPx);
		translateUnit = 'px';

		// Apply drag offset
		if (isDragging) {
			translateX += dragOffset;
		}
	} else {
		// Percentage mode: each slide takes an equal share of the container
		const slidePercentage = 100 / visibleSlides;
		translateX = -(currentIndex * slidePercentage);
		translateUnit = '%';

		// Apply drag offset
		if (isDragging && trackRef.current) {
			const containerWidth = trackRef.current.parentElement?.offsetWidth || 0;
			const dragPercentage = (dragOffset / containerWidth) * 100;
			translateX += dragPercentage;
		}
	}

	// Determine if navigation should be disabled
	const isPrevDisabled = !loop && currentIndex === 0;
	const isNextDisabled = !loop && currentIndex >= maxIndex;

	//initialize lang
	const defaultLang: Partial<SlideshowLang> = {
		pauseButton: {
			value: isPlaying ? 'Pause' : 'Play',
			attributes: {
				'aria-label': isPlaying ? 'Pause slideshow' : 'Resume slideshow',
			},
		},
		nextButton: {
			attributes: {
				'aria-label': `Next slides${isNextDisabled ? ' (disabled)' : ''}`,
			},
		},
		prevButton: {
			attributes: {
				'aria-label': `Previous slides${isPrevDisabled ? ' (disabled)' : ''}`,
			},
		},
		srInstructions: {
			value: `Use arrow keys to navigate slides. Press spacebar to pause autoplay. Press home or end to go to first or last slide group.${' '}${
				touchDragging && 'Swipe left or right to navigate on touch devices.'
			}`,
		},
	};

	//deep merge with props.lang
	const lang = deepmerge(defaultLang, props.lang || {});
	const mergedLang = useLang(
		lang as any,
		{
			isPlaying,
			isNextDisabled,
			isPrevDisabled,
		},
		{ activeBreakpoint: globalTheme?.activeBreakpoint }
	);

	return (
		<CacheProvider>
			<div
				{...styling}
				className={classnames('ss__slideshow', className)}
				ref={slideshowRef}
				role="region"
				aria-label={ariaLabel}
				aria-labelledby={ariaLabelledBy}
				aria-roledescription="slideshow"
				onMouseEnter={handleMouseEnter}
				onMouseLeave={handleMouseLeave}
				// @ts-ignore - ignore
				onKeyDown={handleKeyDown}
				tabIndex={0}
			>
				{/* Screen reader announcements */}
				<div className="ss__slideshow__sr-only" {...mergedLang.srInstructions.all}></div>
				{/* END Screen reader announcements */}

				{/* Drag handlers live on the container rather than the track: the track's box stays the
				    container's width and is translated, so once the slideshow has moved the slides on the
				    far side overflow the track's box and the gaps between them hit the container instead. */}
				<div
					className="ss__slideshow__container"
					// @ts-ignore - capture-phase click
					onClickCapture={touchDragging ? handleContainerClickCapture : undefined}
					// Touch events
					// @ts-ignore - touch events
					onTouchStart={touchDragging ? (event: TouchEvent) => handleDragStart(event.touches[0].clientX) : undefined}
					// @ts-ignore - touch events
					onTouchMove={
						touchDragging
							? (event: TouchEvent) => {
									if (isDraggingRef.current) {
										event.preventDefault(); // Prevent scrolling while dragging
									}
									const touch = event.touches[0];
									handleDragMove(touch.clientX);
							  }
							: undefined
					}
					onTouchEnd={touchDragging ? handleDragEnd : undefined}
					// mouse events for desktop dragging
					// move/up are bound on document in handleMouseDown so the drag keeps tracking outside the container
					// @ts-ignore - mouse events
					onMouseDown={touchDragging ? handleMouseDown : undefined}
				>
					<div
						ref={trackRef}
						className={classnames('ss__slideshow__track', {
							'ss__slideshow__track--dragging': isDragging,
							'ss__slideshow__track--centered': centerInsufficientSlides && totalSlides <= computedSlidesToShow,
						})}
						style={{ transform: `translateX(${translateX}${translateUnit})` }}
						role="group"
						aria-label={`Slide group ${currentIndex} of ${totalDots}`}
					>
						{normalizedSlides.map((slide, index) => {
							const isVisible = index >= currentIndex && index < currentIndex + computedSlidesToShow;
							const hasClickHandler = !!slide.onClick;
							const hasContent = !!slide.content;
							const imageAlt = slide.alt || slideImageAlt || `Image ${index + 1}`;

							const defaultLang: Partial<SlideshowLang> = {
								slide: {
									attributes: {
										'aria-label': hasClickHandler ? `Click to view ${imageAlt}` : `${imageAlt} ${index + 1} of ${normalizedSlides.length}`,
									},
								},
							};

							//deep merge with props.lang
							const slideLang = deepmerge(defaultLang, props.lang || {});
							const slideLangObj = useLang(
								slideLang as any,
								{
									hasClickHandler,
									imageAlt,
									index,
									slidesLength: normalizedSlides.length,
								},
								{ activeBreakpoint: globalTheme?.activeBreakpoint }
							);

							return (
								<div
									key={index}
									{...slideLangObj.slide.all}
									className={classnames('ss__slideshow__slide', {
										'ss__slideshow__slide--clickable': hasClickHandler,
										'ss__slideshow__slide--content': hasContent,
									})}
									role={hasClickHandler ? 'button' : hasContent ? 'presentation' : 'img'}
									aria-hidden={!isVisible}
									tabIndex={hasClickHandler && isVisible ? 0 : -1}
									onClick={hasClickHandler ? () => handleSlideClick(slide, index) : undefined}
									onKeyDown={hasClickHandler ? (e: any) => handleSlideKeyDown(e, slide, index) : undefined}
								>
									{hasContent ? slide.content : <Image {...subProps.Image} src={slide.src || fallbackImage!} alt={isVisible ? imageAlt : ''} />}
								</div>
							);
						})}
					</div>
				</div>

				{Boolean(alwaysShowNavigation || (showNavigation && normalizedSlides.length > computedSlidesToShow)) && (
					<>
						<div className="ss__slideshow__navigation ss__slideshow__navigation--prev">
							<Button
								icon="angle-left"
								className={'ss__slideshow__prev'}
								disabled={isPrevDisabled}
								{...mergedLang.prevButton.all}
								{...subProps.PrevButton}
								onClick={goToPrevious}
							/>
						</div>
						<div className="ss__slideshow__navigation ss__slideshow__navigation--next">
							<Button
								className={'ss__slideshow__next'}
								icon="angle-right"
								disabled={isNextDisabled}
								{...mergedLang.nextButton.all}
								{...subProps.NextButton}
								onClick={goToNext}
							/>
						</div>
					</>
				)}

				{showPagination && totalSlides > visibleSlides && (
					<div className="ss__slideshow__pagination" role="tablist" aria-label="Slide navigation">
						{slideGroups.map((_, index: number) => {
							const defaultLang: Partial<SlideshowLang> = {
								paginationButton: {
									attributes: {
										'aria-label': `Go to slide group ${index + 1} of ${totalDots}`,
									},
								},
							};

							//deep merge with props.lang
							const paginationLang = deepmerge(defaultLang, props.lang || {});
							const paginationLangObj = useLang(
								paginationLang as any,
								{
									index,
									totalDots,
								},
								{ activeBreakpoint: globalTheme?.activeBreakpoint }
							);
							const selected = currentDotIndex === index;
							const subpropsToUse = selected ? subProps.PaginationCurrentButton : subProps.PaginationButton;
							return (
								<Button
									key={index}
									className={classnames('ss__slideshow__dot', {
										'ss__slideshow__dot--active': selected,
									})}
									onClick={() => goToSlide(index)}
									aria-selected={selected}
									{...paginationLangObj.paginationButton.all}
									{...subpropsToUse}
								>
									<span className={'ss__slideshow__dot-inner'}></span>
								</Button>
							);
						})}
					</div>
				)}

				{autoPlay && (
					<Button className="ss__slideshow__sr-only" {...subProps.PauseButton} onClick={togglePlayPause} {...mergedLang.pauseButton.all} />
				)}
			</div>
		</CacheProvider>
	);
});

export interface SlideshowLang {
	pauseButton: Lang<{
		isPlaying: boolean;
		isNextDisabled: boolean;
		isPrevDisabled: boolean;
	}>;
	paginationButton: LangAttributes<{
		index: number;
		totalDots: number;
	}>;
	nextButton: Lang<{
		isPlaying: boolean;
		isNextDisabled: boolean;
		isPrevDisabled: boolean;
	}>;
	prevButton: Lang<{
		isPlaying: boolean;
		isNextDisabled: boolean;
		isPrevDisabled: boolean;
	}>;
	slide: LangAttributes<{
		hasClickHandler: boolean;
		imageAlt: string;
		index: number;
		slidesLength: number;
	}>;
	srInstructions: Lang<{
		touchDragging: boolean;
	}>;
}

export interface SlideshowSlide {
	src?: string;
	alt?: string;
	onClick?: (slide: SlideshowSlide, index: number) => void;
	content?: JSX.Element;
}

export type SlideshowProps = {
	lang?: Partial<SlideshowLang>;
} & SlideshowTemplatesLegalProps &
	ComponentProps<SlideshowProps>;

export type SlideshowTemplatesLegalProps = {
	slides: (string | SlideshowSlide)[];
	fallbackImage?: string;
	autoPlay?: boolean;
	autoPlayInterval?: number;
	showNavigation?: boolean;
	overlayNavigation?: boolean;
	alwaysShowNavigation?: boolean;
	centerInsufficientSlides?: boolean;
	showPagination?: boolean;
	loop?: boolean;
	slidesToShow?: number;
	slideWidth?: number;
	slidesToMove?: number;
	startIndex?: number;
	gap?: number;
	slideImageAlt?: string;
	ariaLabel?: string;
	ariaLabelledBy?: string;
	touchDragging?: boolean;
	dragThreshold?: number;
	dragClickThreshold?: number;
};

interface SlideshowSubProps {
	Image: Partial<ImageProps>;
	PrevButton: Partial<ButtonProps>;
	NextButton: Partial<ButtonProps>;
	PaginationButton: Partial<ButtonProps>;
	PaginationCurrentButton: Partial<ButtonProps>;
	PauseButton: Partial<ButtonProps>;
}
