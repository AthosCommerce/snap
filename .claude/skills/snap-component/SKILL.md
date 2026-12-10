---
name: snap-component
description: Build, change, rename or remove a Snap Preact component, prop, lang key, named instance, theme entry or hook in packages/snap-preact/components (Atoms/Molecules/Organisms/Templates). Covers the component anatomy (mergeProps, mergeStyles, subProps, useCustomComponentOverride, useLang, classnames ss__block__element--modifier), the registration touchpoints that fail silently (index.ts, themeComponents.ts, LibraryStore.ts, langComponents.ts, languages/*.ts, theme tier spreads, sitemap), readme and Storybook story conventions, and the hooks catalogue.
---

# Components and hooks

Router into [`docs/skills/components/`](../../../docs/skills/components/README.md) and
[`packages/snap-preact/components/AGENTS.md`](../../../packages/snap-preact/components/AGENTS.md),
which are authoritative. Per Constitution §11 this file points; it does not restate.

Load `snap-conventions` first.

**Pre-flight first** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
process doc's section for this task, or say in one line that it can't be read.

## Read in this order

| # | File | Why |
|---|---|---|
| 1 | [`components/AGENTS.md`](../../../packages/snap-preact/components/AGENTS.md) | the rules: anatomy, default styles, classnames, lang, a11y, docs |
| 2 | [`docs/skills/components/README.md`](../../../docs/skills/components/README.md) | layout and the annotated Button walkthrough |
| 3 | [`components/touchpoints.yml`](../../../docs/skills/components/touchpoints.yml) | every file for this kind of change, and which misses are silent |
| 4 | the reference component from [`core/copy-from.yml`](../../../docs/skills/core/copy-from.yml) | copy its shape |

Then, as needed:

| Need | File |
|---|---|
| A hook: use an existing one or add one | [`components/hooks.yml`](../../../docs/skills/components/hooks.yml) |
| Theme overrides, treePath, selector priority, default layouts, the `eslint/` config rules | [`packages/snap-preact/AGENTS.md`](../../../packages/snap-preact/AGENTS.md) |
| Odd behaviour (lang replacing children, classic vs templates mergeProps, hooks after the override gate) | [`components/gotchas.yml`](../../../docs/skills/components/gotchas.yml) |
| The component's test | [`testing/recipes.md` §1–3](../../../docs/skills/testing/recipes.md) |
| readme / story / docs updates | [`docs-updates/README.md`](../../../docs/skills/docs-updates/README.md) |

## Done means

The touchpoint list is complete (tests, readme, story argTypes, lang files and sitemap included), new
surfaces are listed for the PR description (Constitution §2), and the `before_pr` gates in
[`verify.yml`](../../../docs/skills/core/verify.yml) pass. Check rendered behaviour in Storybook
(`npm run storybook:preact`, port 6006) when the change is visual.
