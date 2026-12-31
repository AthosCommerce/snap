import { ComponentChildren, h } from 'preact';
import { useState, StateUpdater, MutableRef, useEffect, useRef, Dispatch } from 'preact/hooks';

import { css } from '@emotion/react';
import classnames from 'classnames';
import { observer } from 'mobx-react-lite';

import { ComponentProps, StyleScript } from '../../../types';
import { Theme, useTheme, CacheProvider, useTreePath } from '../../../providers';
import { useBodyClass, useClickOutside, useCustomComponentOverride } from '../../../hooks';
import { cloneWithProps, defined, mergeProps, mergeStyles } from '../../../utilities';
import { useA11y } from '../../../hooks/useA11y';
import { Overlay, OverlayProps } from '../../Atoms/Overlay';
import { debounce } from '@athoscommerce/snap-toolbox';

const defaultStyles: StyleScript<ModalProps> = () => {
	return css({
		position: 'relative',

		'&.ss__modal--open': {
			'& .ss__modal__content': {
				visibility: 'visible',
				opacity: 1,
			},
		},
		'&.ss__modal--disabled': {
			'& .ss__modal__button': {
				cursor: 'initial',
			},
		},
		'.ss__modal__button': {
			cursor: 'pointer',
		},
		'.ss__modal__content': {
			backgroundColor: '#fff',
			position: 'absolute',
			minWidth: '100%',
			visibility: 'hidden',
			opacity: 0,
			top: 'auto',
			left: 0,
			zIndex: 10004,
		},
	});
};

export const Modal = observer((properties: ModalProps) => {
	const globalTheme: Theme = useTheme();
	const globalTreePath = useTreePath();

	const defaultProps: Partial<ModalProps> = {
		startOpen: false,
		disableA11y: false,
		lockScroll: true,
		overlayColor: 'rgba(0,0,0,0.8)',
		bodyClassName: 'ssModalOpen',
		treePath: globalTreePath,
	};

	const props = mergeProps('modal', globalTheme, defaultProps, properties);

	const {
		button,
		content,
		buttonSelector,
		children,
		disabled,
		open,
		onClick,
		lockScroll,
		startOpen,
		disableClickOutside,
		disableA11y,
		className,
		internalClassName,
		disableStyles,
		overlayColor,
		onOverlayClick,
		bodyClassName,
		treePath,
	} = props;

	const { overrideElement, shouldRenderDefault } = useCustomComponentOverride('modal', props);

	if (!shouldRenderDefault) {
		return overrideElement;
	}

	const subProps: ModalSubProps = {
		overlay: {
			// default props
			internalClassName: 'ss__modal__overlay',
			onClick: (e) => {
				onOverlayClick && onOverlayClick(e);
				toggleShowContent();
			},
			// inherited props
			...defined({
				disableStyles,
				color: overlayColor,
			}),
			// component theme overrides
			theme: props?.theme,
			treePath,
		},
	};

	let showContent: boolean | undefined, setShowContent: undefined | Dispatch<StateUpdater<boolean | undefined>>;

	const stateful = open === undefined;
	if (stateful) {
		[showContent, setShowContent] = useState<boolean | undefined>(startOpen);
	} else {
		showContent = open;
	}

	let innerRef: MutableRef<HTMLElement | undefined> | undefined;
	if (!disableClickOutside) {
		innerRef = useClickOutside(() => {
			if (showContent) {
				if (!disabled) {
					stateful && setShowContent && setShowContent(false);
				}
			}
		});
	}

	const toggleShowContent = () => {
		if (stateful) {
			setShowContent &&
				setShowContent((prev?: boolean) => {
					return !prev;
				});
		}
		// overflow will be handled by useEffect below
	};

	const styling = mergeStyles<ModalProps>(props, defaultStyles);

	useBodyClass(bodyClassName, Boolean(showContent));

	// Effect to lock/unlock scroll when modal opens/closes
	useEffect(() => {
		if (showContent && lockScroll) {
			document.body.style.overflow = 'hidden';
		} else {
			document.body.style.overflow = '';
		}
		return () => {
			document.body.style.overflow = '';
		};
	}, [showContent, lockScroll]);

	// The resize listener below is registered once (on mount), so it must read the open/lock state
	// through refs — capturing `showContent` directly would freeze its mount-time value in the
	// listener closure. The quickview modal mounts open, so that stale `true` would re-lock the
	// page on any resize after the modal was closed.
	const showContentRef = useRef(showContent);
	const lockScrollRef = useRef(lockScroll);
	showContentRef.current = showContent;
	lockScrollRef.current = lockScroll;

	useEffect(() => {
		const existingButton = buttonSelector ? (typeof buttonSelector === 'string' ? document.querySelector(buttonSelector) : buttonSelector) : null;

		// Re-asserts the scroll lock after a resize: other components (e.g. Slideout) write
		// `document.body.style.overflow` on render and can clobber the lock while the modal is open.
		// The delay lets those renders settle first; `unmounted` keeps a pending re-lock from firing
		// after cleanup has already released the body.
		let unmounted = false;
		let overflowTimeout: ReturnType<typeof setTimeout>;
		const debouncedHandleResize = debounce(() => {
			clearTimeout(overflowTimeout);
			overflowTimeout = setTimeout(() => {
				if (unmounted) return;
				if (showContentRef.current && lockScrollRef.current) {
					document.body.style.overflow = 'hidden';
				} else {
					document.body.style.overflow = '';
				}
			}, 100);
		}, 10);

		const clickListener = (e: Event) => {
			toggleShowContent();
			onClick && onClick(e as unknown as React.MouseEvent<HTMLDivElement, MouseEvent>);
		};

		if (existingButton) {
			if (!disabled) {
				existingButton.addEventListener('click', clickListener);
			}
		}
		window.addEventListener('resize', debouncedHandleResize);

		return () => {
			unmounted = true;
			clearTimeout(overflowTimeout);
			window.removeEventListener('resize', debouncedHandleResize);
			if (existingButton) {
				existingButton.removeEventListener('click', clickListener);
			}
		};
	}, []);

	return (
		<CacheProvider>
			<div
				{...styling}
				className={classnames('ss__modal', { 'ss__modal--open': showContent }, { 'ss__modal--disabled': disabled }, className, internalClassName)}
				ref={innerRef as React.LegacyRef<HTMLDivElement>}
			>
				{!buttonSelector && button && (
					<div
						className="ss__modal__button"
						ref={(e) => (!disableA11y ? useA11y(e) : null)}
						aria-expanded={showContent}
						role="button"
						onClick={(e) => {
							if (!disabled) {
								toggleShowContent();
								onClick && onClick(e);
							}
						}}
					>
						{cloneWithProps(button, { open: showContent, toggleOpen: toggleShowContent, treePath })}
					</div>
				)}

				{(content || children) && showContent && (
					<div className={`ss__modal__content`} ref={(e) => (!disableA11y ? useA11y(e) : null)}>
						{cloneWithProps(content, { open: showContent, toggleOpen: toggleShowContent, treePath })}
						{cloneWithProps(children, { open: showContent, toggleOpen: toggleShowContent, treePath })}
					</div>
				)}

				<Overlay {...subProps.overlay} active={Boolean(showContent)} />
			</div>
		</CacheProvider>
	);
});

export type ModalProps = ModalTemplatesLegalProps & ComponentProps<ModalProps>;

export type ModalTemplatesLegalProps = {
	button?: string | JSX.Element;
	lockScroll?: boolean;
	buttonSelector?: string | Element;
	content?: string | JSX.Element;
	children?: ComponentChildren;
	disabled?: boolean;
	open?: boolean;
	onClick?: (event: React.MouseEvent<HTMLDivElement, MouseEvent>) => void;
	startOpen?: boolean;
	disableClickOutside?: boolean;
	disableA11y?: boolean;
	overlayColor?: string;
	onOverlayClick?: (event: React.MouseEvent<HTMLDivElement, Event>) => void;
	bodyClassName?: string;
};

interface ModalSubProps {
	overlay: Partial<OverlayProps>;
}
