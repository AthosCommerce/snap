import { h } from 'preact';

import { jsx, css } from '@emotion/react';
import classnames from 'classnames';
import { observer } from 'mobx-react-lite';

import { defined, mergeProps, mergeStyles } from '../../../utilities';
import { Theme, useTheme, CacheProvider, useTreePath } from '../../../providers';
import { ComponentProps, StyleScript } from '../../../types';
import { MutableRef, useRef, useState } from 'preact/hooks';
import { Button, ButtonProps } from '../../Atoms/Button';
import deepmerge from 'deepmerge';
import { Lang, LangAttributes, useLang } from '../../../hooks/useLang';
import { useCustomComponentOverride } from '../../../hooks';

const defaultStyles: StyleScript<SearchInputProps> = ({ theme }) => {
	return css({
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		border: `1px solid ${theme?.variables?.colors?.primary || '#ccc'}`,

		'& .ss__icon': {
			padding: '5px',
		},

		'& .ss__search-input__input': {
			width: '100%',
			outline: 'none',
			border: '0',
			boxSizing: 'border-box',
		},
		'& .ss__search-input__button--close-search-button': {
			padding: '0px',
			border: '0px',
		},
		'& .ss__search-input__icons': {
			display: 'flex',
			alignItems: 'center',

			'& .ss__button': {
				padding: '0px',
				border: '0px',
			},
		},
	});
};

export const SearchInput = observer((properties: SearchInputProps) => {
	const globalTheme: Theme = useTheme();
	const globalTreePath = useTreePath();
	const defaultProps: Partial<SearchInputProps> = {
		placeholderText: 'Search',
		treePath: globalTreePath,
		submitSearchButton: {
			icon: 'search-thin',
		},
		clearSearchButton: {
			icon: 'close-thin',
		},
	};

	const props = mergeProps('searchInput', globalTheme, defaultProps, properties);

	props.submitSearchButton = {
		//defaults
		...defaultProps.submitSearchButton,
		//theme
		...props.submitSearchButton,
		//passed in properties
		...properties?.submitSearchButton,
	};
	props.clearSearchButton = {
		//defaults
		...defaultProps.clearSearchButton,
		//theme
		...props.clearSearchButton,
		//passed in properties
		...properties?.clearSearchButton,
	};
	props.closeSearchButton = {
		//defaults
		...defaultProps.closeSearchButton,
		//theme
		...props.closeSearchButton,
		//passed in properties
		...properties?.closeSearchButton,
	};
	props.chatButton = {
		//defaults
		...defaultProps.chatButton,
		//theme
		...props.chatButton,
		//passed in properties
		...properties?.chatButton,
	};

	const {
		placeholderText,
		value,
		defaultValue,
		submitSearchButton,
		closeSearchButton,
		clearSearchButton,
		chatButton,
		hideSubmitSearchButton,
		hideClearSearchButton,
		hideCloseSearchButton,
		hideChatButton,
		inputRef,
		inputName,
		onChange,
		onClick,
		onKeyDown,
		onKeyUp,
		onSubmit,
		disabled,
		disableStyles,
		className,
		internalClassName,
		treePath,
	} = props;

	const { overrideElement, shouldRenderDefault } = useCustomComponentOverride('searchInput', props);

	if (!shouldRenderDefault) {
		return overrideElement;
	}

	const stateful = value === undefined;

	// hooks run unconditionally so their order holds when value switches between provided and not provided
	const [stateValue, setStateValue] = useState(defaultValue || '');
	const inputValue = stateful ? stateValue : value;
	const setInputValue = stateful ? setStateValue : undefined;

	// submit reads the element's value, which can be set outside of render (e.g. by the clear button)
	const internalInputRef: MutableRef<HTMLInputElement | null> = useRef(null);
	const renderedInputRef = inputRef || internalInputRef;

	const subProps: SearchInputSubProps = {
		submitSearchButton: {
			// default props
			...submitSearchButton,
			internalClassName: 'ss__search-input__button--submit-search-button',
			name: 'submit-search',
			onClick: (e) => {
				submitSearchButton?.onClick && submitSearchButton.onClick(e);

				!disabled && onSubmit && onSubmit(e, renderedInputRef.current?.value ?? '');
			},

			// inherited props
			...defined({
				disableStyles,
			}),
			// component theme overrides
			theme: props?.theme,
			treePath,
		},
		clearSearchButton: {
			// default props
			...clearSearchButton,
			internalClassName: 'ss__search-input__button--clear-search-button',
			name: 'clear-search',
			onClick: (e) => {
				if (inputRef?.current) {
					//reset the input value
					(inputRef?.current as HTMLInputElement).value = '';
					//manually trigger the input event so our event listeners in useAcRenderedInput hook get triggered
					//and update pre-existing search inputs with new value
					(inputRef?.current as HTMLInputElement).dispatchEvent(new Event('input', { bubbles: true }));
				}

				setInputValue && setInputValue('');

				clearSearchButton?.onClick && clearSearchButton.onClick(e);
			},
			// inherited props
			...defined({
				disableStyles,
			}),
			// component theme overrides
			theme: props?.theme,
			treePath,
		},
		closeSearchButton: {
			// default props
			...closeSearchButton,
			internalClassName: 'ss__search-input__button--close-search-button',
			name: 'close-search',
			// inherited props
			...defined({
				disableStyles,
			}),
			// component theme overrides
			theme: props?.theme,
			treePath,
		},
		chatButton: {
			// default props
			...chatButton,
			internalClassName: 'ss__search-input__button--chat-button',
			name: 'chat',
			// inherited props
			...defined({
				disableStyles,
			}),
			// component theme overrides
			theme: props?.theme,
			treePath,
		},
	};

	const styling = mergeStyles<SearchInputProps>(props, defaultStyles);

	//initialize lang
	const defaultLang: Partial<SearchInputLang> = {
		placeholderText: {
			attributes: {
				placeholder: placeholderText,
			},
		},
		closeSearchButton: {
			attributes: {
				'aria-label': 'Close Search',
			},
		},
		clearSearchButton: {
			attributes: {
				'aria-label': 'Clear Search',
			},
		},
		submitSearchButton: {
			attributes: {
				'aria-label': 'Submit Search',
			},
		},
		chatButton: {
			attributes: {
				'aria-label': 'Open Chat',
			},
		},
	};

	//deep merge with props.lang
	const lang = deepmerge(defaultLang, props.lang || {});
	const mergedLang = useLang(lang as any, {}, { activeBreakpoint: globalTheme?.activeBreakpoint });

	return (
		<CacheProvider>
			<div
				{...styling}
				className={classnames('ss__search-input', { 'ss__input--disabled': disabled }, className, internalClassName)}
				onClick={(e: React.MouseEvent<HTMLElement, MouseEvent>) => !disabled && onClick && onClick(e)}
			>
				{!hideCloseSearchButton && closeSearchButton && <Button {...subProps.closeSearchButton} {...mergedLang.closeSearchButton.all} />}

				<input
					type="text"
					className="ss__search-input__input"
					{...mergedLang.placeholderText.attributes}
					value={inputValue}
					name={inputName}
					ref={renderedInputRef}
					onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
						onKeyDown && onKeyDown(e);

						// an Enter that confirms an IME composition is not a submit. Preact passes the native event, whose
						// isComposing React's event type does not declare; keyCode 229 covers browsers that only report that
						const composing = ('isComposing' in e && e.isComposing === true) || e.keyCode === 229;
						if (onSubmit && e.key === 'Enter' && !composing) {
							onSubmit(e, e.currentTarget.value);
						}
					}}
					onKeyUp={(e: React.KeyboardEvent<HTMLInputElement>) => onKeyUp && onKeyUp(e)}
					onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
						if (setInputValue) {
							setInputValue(e.target.value || '');
						}
						onChange && onChange(e);
					}}
					disabled={disabled}
				/>
				<div className="ss__search-input__icons">
					{!hideClearSearchButton && clearSearchButton && inputValue?.length ? (
						<Button {...subProps.clearSearchButton} {...mergedLang.clearSearchButton.all} />
					) : null}
					{!hideChatButton && chatButton?.icon ? <Button {...subProps.chatButton} {...mergedLang.chatButton.all} /> : null}

					{!hideSubmitSearchButton && submitSearchButton && <Button {...subProps.submitSearchButton} {...mergedLang.submitSearchButton.all} />}
				</div>
			</div>
		</CacheProvider>
	);
});

export type SearchInputProps = {
	lang?: Partial<SearchInputLang>;
	inputRef?: MutableRef<HTMLInputElement | null>;
	value?: string;
	defaultValue?: string;
} & SearchInputTemplatesLegalProps &
	ComponentProps<SearchInputProps>;

export type SearchInputTemplatesLegalProps = {
	placeholderText?: string;
	submitSearchButton?: Buttons;
	clearSearchButton?: Buttons;
	closeSearchButton?: Buttons;
	chatButton?: Buttons;
	hideSubmitSearchButton?: boolean;
	hideClearSearchButton?: boolean;
	hideCloseSearchButton?: boolean;
	hideChatButton?: boolean;
	inputName?: string;
	disabled?: boolean;
	onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
	onKeyUp?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
	onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
	onClick?: (e: React.MouseEvent<HTMLElement, MouseEvent>) => void;
	onSubmit?: (e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent<HTMLElement, MouseEvent>, value: string) => void;
	disableA11y?: boolean;
};

type Buttons = Partial<ButtonProps>;

interface SearchInputSubProps {
	submitSearchButton: Partial<ButtonProps>;
	clearSearchButton: Partial<ButtonProps>;
	closeSearchButton: Partial<ButtonProps>;
	chatButton: Partial<ButtonProps>;
}

export interface SearchInputLang {
	placeholderText?: LangAttributes<never>;
	closeSearchButton?: Lang<never>;
	clearSearchButton?: Lang<never>;
	submitSearchButton?: Lang<never>;
	chatButton?: Lang<never>;
}
