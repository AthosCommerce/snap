---
applyTo: "packages/snap-preact/components/**"
---

# Components: review checklist

Condensed from `packages/snap-preact/components/AGENTS.md` (authoritative) and
`docs/skills/components/touchpoints.yml`. Findings on added or changed lines only.

## Anatomy
- Props via `mergeProps('<type>', globalTheme, defaultProps, properties)`. Defaults belong in `defaultProps`, not scattered `||` fallbacks.
- `const styling = mergeStyles(props, defaultStyles)` spread **first** on the root. Setting `style` or `css` on the root after the spread overrides consumer styles, which is a finding. Don't pass non-prop values into `mergeStyles`.
- Children get `subProps` with `internalClassName`, inherited values wrapped in `defined({...})`, `theme: props.theme` and `treePath`. Don't append to `treePath` manually.
- Component wrapped in `observer(...)` and root in `<CacheProvider>`. Hidden by props ⇒ return `null`, not an empty container.
- New code calls hooks **before** `useCustomComponentOverride`'s early return, and never conditionally.
- Store/controller come in as props (`const store = pagination || controller?.store?.pagination`).

## Default styles
- Function and layout only. Colours, backgrounds, borders, radii and fonts come from themes / `theme.variables`. A new hardcoded colour is a finding.
- Don't generate styles a prop makes irrelevant. Derive sizes and timings from props.

## Classnames (public interface)
- `ss__block__element--modifier`, kebab-case, block = component name. No generic (`ss__active`) or abbreviated names.
- Modifiers on the root only, one per state (no `--visible` + `--hidden` pairs).
- Renaming or removing a released classname is breaking.

## Text, lang, a11y
- No hardcoded user-facing text in markup (including separators, punctuation, "Clear all"). Use a typed `XLang`, an English `defaultLang` and `useLang`.
- A lang `value` renders as `dangerouslySetInnerHTML` and replaces JSX children on that element.
- Correct elements (`button` for actions, `label` only for form controls); list controls get `listbox`/`option`/`radiogroup`/`aria-selected`; overlays trap focus, close on Escape and restore focus.

## Registration: silent misses (check when a component, prop type or lang key is added)
- `components/src/index.ts` export.
- `providers/themeComponents.ts`: the four `ThemeComponents*` blocks, `ALL_CUSTOM_COMPONENT_TYPES`, `ComponentTypePropsMap`.
- `src/Templates/Stores/LibraryStore.ts` (+ `LibraryStore.test.ts`) for Snap Templates components.
- `providers/langComponents.ts` and `src/Templates/Stores/library/languages/*.ts` for lang keys.
- Theme tier `index.ts` spreads `default` / `mobile` / `tablet` / `desktop` separately; check that none is missing.
- A new `<X name="foo">` instance adds `'foo'` to that child's `*Names` union.
- Config-safe props go in `XTemplatesLegalProps`; JSX, lang, controller and store props go in `XProps`.

## Docs and tests in the same PR
- `readme.md`: a `### prop` section per new prop, the `## Lang` table updated, sub-components listed.
- Story: argTypes entry with description, type summary, category and a `defaultValue` equal to the real default; `{...args}` spread last.
- Story title or readme import changed ⇒ `docs-sitemap.json` regenerated.
- `X.test.tsx` covers each new prop's **behaviour**.
- No markdown under `components/src/` other than component `readme.md`, because the docs feed publishes it.
