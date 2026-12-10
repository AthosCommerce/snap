---
applyTo: "packages/snap-preact/src/**,packages/snap-preact/eslint/**"
---

# Snap / Snap Templates / config lint: review checklist

Condensed from `packages/snap-preact/AGENTS.md` (authoritative) and `docs/skills/architecture/`.
Findings on added or changed lines only.

## Theming and selectors
- Behaviour is pinned by `components/src/utilities/mergeProps*.test.ts` and `src/Templates/Stores/ThemeStore.test.ts`. A change to layers, weights, treePath or selector matching must update those tests, and `packages/snap-preact/AGENTS.md` if the documented behaviour changed.
- A change to a template's default layout (`Search.tsx` subProps, `AutocompleteLayout` defaults, `themes/themeComponents/*.ts`) must update the default-layout tables in `eslint/src/utils/banners.cjs` in the same PR. `layoutBannerDefaults.test.ts` does not cover template internals.
- Themes style; they don't change layouts or hide props.

## Lint plugin (`eslint/`)
- One rule per file in `eslint/src/rules/`, with a test in `eslint/tests/`.
- A new rule goes in `index.cjs` under both `rules` and `configs.recommended`.
- Never add rules to the deprecated `validate-config` alias.
- An open-named selector type change must mirror `ThemeComponentOpenNamedComponentTypes` ↔ `OPEN_NAMED_COMPONENT_PROPS_TYPE` (`override-selectors.cjs`).

## Plugins and config
- A new Snap Templates plugin touches the snap-platforms implementation + export, the library re-export (`src/Templates/Stores/library/plugins/<platform>/`), `LibraryStore.ts`, the `TemplateStore.ts` config type, `SnapTemplates.tsx` (imports, `TemplatePlugins`, `createPlugins`), `docs/TEMPLATES_PLUGINS.md` and tests.
- Plugin names follow `pluginX` / `plugin<Platform>X`. Tab plugins don't inherit root plugins; keep that behaviour.
- A recommendation setting must be mapped explicitly in `RecommendationInstantiator.tsx`; otherwise it is silently dropped.
- Lazy controller creation (`import('./create/…')`) stays lazy. Search stays eager.

## General
- Logging goes through the instance logger. No new `console.*`.
- Don't break released config keys, `window.athos` APIs or global events (`setupEvents.ts`) without a compatible path.
