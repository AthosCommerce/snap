# Components (`packages/snap-preact/components/src`)

How a Snap Preact component is built, registered, documented and tested. **The rules** are
[`components/AGENTS.md`](../../../packages/snap-preact/components/AGENTS.md) (anatomy, default
styles, classnames, lang, a11y, docs) and, for theming and selectors,
[`snap-preact/AGENTS.md`](../../../packages/snap-preact/AGENTS.md). This folder is the **how**.

| File | Read when |
|---|---|
| this page | always first: layout, the anatomy walkthrough |
| [`touchpoints.yml`](./touchpoints.yml) | adding, renaming or removing a component, prop, lang key or named instance. Lists every file and what breaks silently |
| [`hooks.yml`](./hooks.yml) | using or adding a hook |
| [`gotchas.yml`](./gotchas.yml) | something behaves unexpectedly, or before reviewing a component diff |
| [`../testing/recipes.md`](../testing/recipes.md#1-component-snap-preactcomponentssrc) | writing the component's test |

Assistant entry point: `/snap-component` (Claude Code). Copilot applies
`.github/instructions/components.instructions.md` automatically to these paths.

## Layout

| Dir | Contents |
|---|---|
| `components/Atoms/` (19 public) · `Molecules/` (35) · `Organisms/` · `Templates/` · `Trackers/` | Atomic-design tiers. A disabled component has every file renamed `*.nope` (precedent: `Atoms/Toggle`) |
| `hooks/` | all custom hooks, one per file, barrel `hooks/index.ts` ([`hooks.yml`](./hooks.yml)) |
| `providers/` | `theme.ts` (ThemeProvider, `defaultTheme`), `cache.tsx` (Emotion `CacheProvider`, key `ss`), `snap.tsx`, `controller.tsx`, `store.tsx`, `treePath.tsx`, `withTracking.tsx`, **`themeComponents.ts`** (type registry), **`langComponents.ts`** |
| `utilities/` | `mergeProps`, `mergeStyles`, `defined`, `cloneWithProps`, `componentArgs` (Storybook), `snapify.ts` (Storybook controllers), `componentNameToClassName`, … Not exported publicly |
| `themes/` | `base`, `denali`, `pike` (exported and usable), `bocachica`, `snapnco` (in progress, not exported), plus `themeComponents/`, which holds shared per-template layouts every theme spreads (**not** a theme) |
| `types.ts` | `ComponentProps`, `StyleScript`, `ListOption`, `ComponentMap`, … |
| `documentation/` | Storybook MDX pages (published to the docs feed) |
| `../matrix/` | `*.matrix.stories.tsx`, loaded only by `npm run storybook:matrix` |
| `../tests/cypress/component/` | the five component Cypress specs |

Public entry: `components/src/index.ts`, published as `@athoscommerce/snap-preact/components`.

## Anatomy, walked through `Atoms/Button/Button.tsx`

Copy the closest component **of the same tier and shape** (Constitution §1). Good references:
`Atoms/Button` (simple atom), `Molecules/Checkbox` (stateful/controlled), `Molecules/Pagination`
(store-driven, lang with data). Every component folder holds exactly `X.tsx`, `index.ts`
(`export * from './X';`), `readme.md`, `X.stories.tsx` and `X.test.tsx`. Styles are inline; there
are no style files.

```tsx
// 1. Default styles: function and layout only, colours from theme.variables (components/AGENTS.md "Default styles are minimal")
const defaultStyles: StyleScript<ButtonProps> = ({ native, color, theme }) => {
	if (native) return css({});
	return css({ display: 'inline-flex', color: color || theme?.variables?.colors?.primary /* … */ });
};

// 2. observer() so MobX stores re-render the component
export const Button = observer((properties: ButtonProps) => {
	const globalTheme: Theme = useTheme();
	const globalTreePath = useTreePath();

	// 3. Defaults live in defaultProps, merged through the theme layers
	const defaultProps = { disableA11y: false, treePath: globalTreePath };
	const props = mergeProps('button', globalTheme, defaultProps, properties);

	// 4. Destructure; discard styling props with underscore names (lint allows ^_+$)
	const { content, children, disabled, native, onClick, disableA11y, disableStyles, className, internalClassName, icon, lang, treePath,
		style: _, styleScript: __, themeStyleScript: ___, ...additionalProps } = props;

	// 5. Custom-component override gate (Snap Templates `components.button`). New code: call every hook BEFORE this
	const { overrideElement, shouldRenderDefault } = useCustomComponentOverride('button', props);
	if (!shouldRenderDefault) return overrideElement;

	// 6. subProps for children: internalClassName, inherited values wrapped in defined(), theme + treePath
	const subProps: ButtonSubProps = {
		icon: {
			internalClassName: 'ss__button__icon',
			// default props
			// inherited props
			...defined({ disableStyles }),
			// component theme overrides
			theme: props?.theme,
			treePath,
		},
	};

	// 7. Styling spread first on the root; classnames are block, then modifiers, then className, then internalClassName
	const styling = mergeStyles<ButtonProps>(props, defaultStyles);
	const elementProps = {
		...styling,
		className: classnames('ss__button', { 'ss__button--native': native, 'ss__button--disabled': disabled }, className, internalClassName),
		...additionalProps,
	};

	// 8. Text through lang: typed XLang, English in defaultLang, merged with useLang
	const defaultLang = {};
	const mergedLang = useLang(deepmerge(defaultLang, lang || {}) as any, {}, { activeBreakpoint: globalTheme?.activeBreakpoint });

	// 9. Hidden means render nothing; the root is wrapped in CacheProvider; children get treePath through cloneWithProps
	return content || children || icon ? (
		<CacheProvider>
			<div {...(!disableA11y ? { ref: (e: any) => useA11y(e) } : {})} role="button" aria-disabled={disabled} {...elementProps} {...mergedLang.button?.attributes}>
				{cloneWithProps(children, { treePath })}
				{icon && <Icon {...subProps.icon} {...(typeof icon == 'string' ? { icon } : icon)} />}
			</div>
		</CacheProvider>
	) : null;
});

// 10. Types: config-unsafe props (JSX, lang, controller, store) in XProps; config-safe props in XTemplatesLegalProps
export type ButtonProps = { lang?: Partial<ButtonLang>; name?: ButtonNames; content?: string | JSX.Element } & ButtonTemplatesLegalProps & ComponentProps<ButtonProps>;
export type ButtonTemplatesLegalProps = { color?: string; disabled?: boolean; native?: boolean; onClick?: (e: MouseEvent) => void; disableA11y?: boolean /* … */ };
export interface ButtonLang { button?: Lang<never> }
export type ButtonNames = 'close' | 'apply' /* … every named instance used anywhere */;
```

Notes:

- The `XProps` / `XTemplatesLegalProps` split drives Snap Templates override typing, and the
  Storybook argTypes category `'Templates Legal'` mirrors it. A prop that config can set goes in
  `XTemplatesLegalProps`.
- **Store/controller come in as props** with a fallback: `const store = pagination || controller?.store?.pagination;`
  (`Pagination.tsx`). No component reads the controller from context.
- **Lang with data**: `useLang(lang, { pagination: store }, { activeBreakpoint })`, typed
  `previous: Lang<{ pagination: SearchPaginationStore }>`. A lang `value` renders as
  `dangerouslySetInnerHTML` and **replaces JSX children** on the element it is spread on.
- **Templates** take `alias`: `mergeProps(properties.alias || 'search', …)`, with the class
  `ss__${componentNameToClassName(alias)}`.
- **Classic vs templates theming**: `mergeProps` runs in *classic* mode (exact
  `theme.components[type]` lookup, no selectors) unless `globalTheme.type === 'templates'`. Unit tests
  with `<ThemeProvider theme={{ components: { button: {...} } }}>` exercise classic mode.

## readme.md and stories

- **readme**: `# Name`, one-line description, `## Sub-components` (bullets), `## Usage` (import, then
  one `### propName` per prop with a tsx example), `## Lang` (table of key / description / data
  provided, plus an example). Reference: `Molecules/Checkbox/readme.md`.
- **Story** (CSF3): default export `{ title: '<Tier>/<Name>', component, parameters: { docs: { description: { component: Readme } } }, args, argTypes: { …, ...componentArgs } }`.
  Each argType has `description`, `table: { type: { summary }, category: 'Templates Legal', defaultValue: { summary } }`, `control`.
  **argType order is authoritative** (`.storybook/preserveArgTypesOrder.ts`). Data stories use
  `loaders` with `Snapify.search({ id, globals: { siteId: 'atkzs2' } })` and an `observer` render.
- A story's `title` and readme import decide the public docs URL, so run `npm run build:sitemap` and commit
  `docs-sitemap.json`.
- Every story renders inside a real `SnapTemplates` + `ThemeProvider` + `<TreePathProvider path="storybook">`
  (`.storybook/preview.tsx`); the theme switcher offers `base`, `pike` and `denali`.

## Themes, briefly

Theme objects: `components/src/themes/<theme>/<theme>.ts` (`variables` + `components` + `responsive`),
with per-tier `components/<tier>/index.ts` that spread each component's `default`, `mobile`, `tablet`
and `desktop` **separately**. Forgetting one breakpoint spread silently drops it. Per-component theme
files are `ThemeComponent<'button', ButtonProps, ButtonTemplatesLegalProps>` and style through
`themeStyleScript`. Layouts and hide toggles live in `themes/themeComponents/*.ts`, not in themes. How
override layers, treePaths and selector priority resolve is
[`snap-preact/AGENTS.md`](../../../packages/snap-preact/AGENTS.md). Read it before touching
`ThemeStore`, `mergeProps` or a default layout.
