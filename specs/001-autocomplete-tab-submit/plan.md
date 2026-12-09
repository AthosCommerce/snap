# Implementation Plan: Only the active autocomplete tab submits the search

**Branch**: `feat/SE-400` from `chore/agentic-harness` (rebase onto `develop` once the harness PR merges) | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-autocomplete-tab-submit/spec.md` · Ticket SE-400

**Note**: Filled in by `/speckit-plan`. This is the **Snap override** of the stock Spec Kit template.
It routes into [`docs/skills/`](../../docs/skills/README.md), which is authoritative. Per Constitution
§11 it points and does not restate. Open the sources; don't plan from this page.

## Summary

On a tabbed Snap Templates autocomplete, every tab's `AutocompleteController` handles the shared
input's submit and adds its own spelling correction as `fallbackQuery`, so inactive tabs leak
corrections (and, with an `action`, their `tab=` param) into the results URL. The fix lets only the
active tab handle submission, in three parts:

- **Controller**: a runtime setting `settings.disableSubmit`, checked first in `formSubmit` and
  `enterKey` (before `preventDefault`).
- **Tab manager**: `TabManagerStore.setSubmit()` keeps that setting in step with the active tab,
  alongside the existing `setRedirects()`.
- **Templates**: SnapTemplates starts non-default tabs gated, which covers the gap before the tab manager
  exists.

The form path also removes a leftover hidden `fallbackQuery` when the active tab has no correction.
Decisions and rejected alternatives are in [research.md](./research.md).

**Reference being copied**: `packages/snap-preact/src/Templates/Stores/TabManagerStore.ts`,
`setRedirects()` and its call sites. It is the existing "gate inactive tabs through a runtime
`config.settings` value" mechanism, so this extends it rather than adding a parallel path (§1, §3). Its
tests (`TabManagerStore.test.ts` `describe('redirects')`) are the test precedent.

## Technical Context

**Packages touched**: `snap-store-mobx` (config type) · `snap-controller` (Autocomplete submit handlers) ·
`snap-preact` (`src/Templates`: `TabManagerStore`, `SnapTemplates`)

**Kind of change**: bug fix plus a controller config option →
[`architecture/extending.yml#controller_config_option`](../../docs/skills/architecture/extending.yml)
(its steps are written for Search; the Autocomplete equivalents are used below)

**Snap Templates impact**: `packages/snap-preact/src/Templates` (tab controller creation and tab manager
state). No theme, layout, lint-plugin or editor-UI changes. The setting is deliberately left out of
`autocompleteControllerUI.ts` because integrators shouldn't set it.

**Outside the fixed stack**: none

## Public surface

| Surface | Added / Changed / Removed | Breaking? | Snapp patch step needed? |
|---|---|---|---|
| `AutocompleteStoreConfigSettings.disableSubmit?: boolean` (autocomplete controller `settings.disableSubmit`), documented as managed by Snap Templates. [Contract](./contracts/autocomplete-settings.md) | Added | No: optional, unset by default, not in `defaultConfig` | No |
| Tabbed autocomplete submit behaviour: only the active tab adds `fallbackQuery` and `tab`, fires `beforeSubmit` and submits | Changed (bug fix) | No: the previous behaviour was the bug. Integrators' `beforeSubmit` middleware on tab controllers now runs once per submission, from the active tab only | No. Brixton's `spellCorrection: false` removal is an optional follow-up in its own repo |
| Form submit with no correction now removes a leftover hidden `fallbackQuery` input (all autocompletes) | Changed (bug fix) | No | No |

`TabManagerStore.setSubmit` is `private`, like `setRedirects`, so it isn't a new public method.

## Constitution Check

*GATE: must pass before Phase 0 research. Re-check after Phase 1 design.*

| Source | Pass / Fail / N-A | Evidence or the gap |
|---|---|---|
| [`CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md) §1 precedent | Pass | Copies `setRedirects` and its tests (Reference above) |
| §2 public interfaces | Pass | One additive optional setting, listed above; the developer chose public (spec Clarifications, Option A) |
| §3 extend, don't parallel | Pass | Same runtime `config.settings` gate and lifecycle as redirects; `bind.submit` reuse rejected for cause (research D1) |
| §4 types / [`AGENTS.md#types`](../../AGENTS.md#types) | Pass | One home: `AutocompleteStoreConfigSettings`; Templates settings reuse it. No `any` and no casts beyond the existing `RedirectableConfig`-style narrowing in `TabManagerStore` |
| §5 touchpoints / [`extending.yml#controller_config_option`](../../docs/skills/architecture/extending.yml) | Pass | Type ✓, default (none, deliberate) ✓, behaviour ✓, templates ✓ (typed automatically; editor UI deliberately skipped), docs ✓, tests ✓. Recommendation mapping is N/A (autocomplete only) |
| §6 tests / [`testing/checklist.yml`](../../docs/skills/testing/checklist.yml) | Pass | A regression test that fails without the fix (FR-008), exact-value assertions, and before/after state for `setActive` (research → Testing approach) |
| §7 docs / [`docs-updates/README.md`](../../docs/skills/docs-updates/README.md) (controller config option row) | Pass | `snap-controller/src/Autocomplete/README.md` row + `docs/REFERENCE_TABBED_SEARCH.md` note. `docs/SNAP_AUTOCOMPLETE.md` doesn't list the `bind`/`redirects` settings and integrators shouldn't set this one, so it gets no entry |
| §8 planned, incremental | Pass | File list below, one file at a time in `/speckit-implement`, no git side effects |
| [`AGENTS.md#correctness`](../../AGENTS.md#correctness), sibling paths | Pass | Both submit paths are covered (FR-005). Search tabs don't handle submissions (N/A). Recommendation has no submit |
| `packages/snap-preact/AGENTS.md` (Templates) | N/A | No theme, layout, selector or banner-default changes |
| [`reference/known-drift.md`](../../docs/skills/reference/known-drift.md) | N/A | No drift entries for autocomplete submission or tabs |

## Project Structure

### Documentation (this feature)

```text
specs/001-autocomplete-tab-submit/
├── spec.md
├── plan.md                              # this file
├── research.md                          # decisions D1–D5, test approach
├── data-model.md                        # the new setting and the tab submit-state lifecycle
├── quickstart.md                        # automated + demo-store validation
├── contracts/autocomplete-settings.md   # settings.disableSubmit contract
├── checklists/requirements.md
└── tasks.md                             # /speckit-tasks, next
```

### Source Code (repository root)

```text
packages/snap-store-mobx/src/types.ts                                     # + disableSubmit on AutocompleteStoreConfigSettings
packages/snap-controller/src/Autocomplete/AutocompleteController.ts       # gate formSubmit + enterKey; remove leftover fallbackQuery
packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts  # gate + runtime toggle + leftover removal, both paths
packages/snap-controller/src/Autocomplete/README.md                       # settings table row
packages/snap-preact/src/Templates/Stores/TabManagerStore.ts              # private setSubmit(), called beside setRedirects()
packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts         # setSubmit state + two-controller regression test (FR-008)
packages/snap-preact/src/Templates/SnapTemplates.tsx                      # non-default autocomplete tabs start with disableSubmit: true
packages/snap-preact/src/Templates/SnapTemplates.test.tsx                 # starting gate
docs/REFERENCE_TABBED_SEARCH.md                                           # "only the active tab submits" note
```

**Structure Decision**: these 9 files are the boundary (constitution Execution Constraint 3). Each copies:

- `types.ts`: the sibling `redirects` / `bind` fields.
- Controller handlers: the existing early returns in the same handlers (`enterKey`'s `keyCode` guard).
- `TabManagerStore`: `setRedirects`.
- `SnapTemplates.tsx`: the per-tab `settings` deepmerge already in the loop.
- Tests: the `describe('redirects')` block and the "adds fallback query" test.
- Docs: the `settings.bind.submit` README row and the existing *Matching Autocomplete Tabs to Search
  Tabs* section.

`docs-sitemap.json` is touched only if `build:sitemap -- --check` reports it stale after the README edit.

## Verification

Gates from [`core/verify.yml`](../../docs/skills/core/verify.yml):

- **Always**: `npm run lint && npm run typecheck:tests && npm run test:core`.
- **Because a package README changed**: `npm run build:sitemap -- --check`.
- **Because a public type changed**: `npm run build:prod`.
- **Snap Templates config**: `npm run test --workspace=@athoscommerce/snap-preact`.
- **Cypress**: not required. No rendered output or Cypress command changes, and the demo E2E for tabs
  (`tabbedSearch.cy.js`) uses a single catalog, so it can't show differing corrections.

How a person sees it: [quickstart.md](./quickstart.md) §2, the demo store with two tabs via
`window.mergeSnapConfig`, with steps for `/snap-manual-test`.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| A new public setting (`disableSubmit`) instead of an internal flag | It needs a runtime switch the tab manager in another package can flip. The developer chose public and documented (Option A) | Reusing `bind.submit` is read only at bind time and would be overwritten by Snap Templates (research D1) |
| Starting gate in `SnapTemplates.tsx` as well as `TabManagerStore` | The tab manager is created lazily on the autocomplete's first render, so a submit before that would reach every tab (FR-004) | Creating the tab manager eagerly changes Templates' render and store lifecycle for every tabbed site, which is a larger change than the bug warrants |
