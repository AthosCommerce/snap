# Implementation Plan: Only the Active Autocomplete Tab Submits (SE-400)

**Branch**: `fix/SE-400-redo` from `chore/agentic-harness` (PR base `develop`) | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-autocomplete-tab-submit/spec.md`

**Note**: Filled in by `/speckit-plan`. This is the **Snap override** of the stock Spec Kit template.
It routes into [`docs/skills/`](../../docs/skills/README.md), which is authoritative. Per Constitution
§11 it points and does not restate. Open the sources; don't plan from this page.

## Summary

Every autocomplete tab is a separate controller bound to the same input, and each one handles the submit
and adds its own correction. Fix: a controller setting `settings.disableSubmit`, read at submit time
before `preventDefault`, makes a gated tab behave as if it had no submit handler. Snap Templates keeps it
`true` on every inactive autocomplete tab: at config time for non-default tabs (the controllers bind
before the tab manager exists), then from `TabManagerStore` on construction and every `setActive`. The
form path also removes a stale hidden `fallbackQuery` input when there is no correction, for tabbed and
untabbed autocomplete alike (clarification Q1). Details and rejected alternatives: [research.md](./research.md).

**Reference being copied**: `TabManagerStore.setRedirects` (runtime write to a tab controller's
`config.settings`, read by the controller when it acts) and its `redirects` tests in
`TabManagerStore.test.ts`; `settings.bind.submit` for the controller setting and its README row.

## Technical Context

**Packages touched**: `snap-store-mobx` (config type) · `snap-controller` (Autocomplete) · `snap-preact`
(`src/Templates`: `SnapTemplates.tsx`, `Stores/TabManagerStore.ts`) · `docs/`

**Kind of change**: controller config option ([`extending.yml#controller_config_option`](../../docs/skills/architecture/extending.yml))
plus a Snap Templates behaviour fix.

**Snap Templates impact**: `packages/snap-preact/src` (config creation and tab manager). No theme, layout,
lint rule or editor change: no settings allowlist exists in templates validation or `eslint/` (checked).

**Outside the fixed stack**: none.

## Public surface

| Surface | Added / Changed / Removed | Breaking? | Snapp patch step needed? |
|---|---|---|---|
| `AutocompleteStoreConfigSettings.disableSubmit?: boolean` (controller config, also typed for Snap Templates `autocomplete.settings` and tab `settings`) | Added | No (optional; `undefined` = current behaviour) | No |
| Tabbed autocomplete: `beforeSubmit` fires once per submit (active tab) instead of once per tab | Changed (behaviour) | No; observable to plugins that count `beforeSubmit` calls. Call out in the PR | No |
| Form submit with no correction removes an existing hidden `fallbackQuery` input (tabbed and untabbed) | Changed (behaviour, bug fix) | No | No |

No removals. No sign-off needed before Phase 0.

## Constitution Check

| Source | Pass / Fail / N-A | Evidence or the gap |
|---|---|---|
| [`CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md) | Pass | §1 precedent named above; §2 surface listed; §3 extends the existing `config.settings` runtime-gating mechanism used for redirects rather than a parallel path; §4 typed `boolean`, no `any`; §5 touchpoints below; §6 regression tests committed failing (`1187d4104`); §7 README and tab docs in the file list; §8 file list below awaits go-ahead before `/speckit-implement`. |
| [`AGENTS.md` Standards](../../AGENTS.md#standards) + `packages/snap-preact/AGENTS.md` | Pass | Public interface listed (`#public-interfaces-are-long-term-commitments`); data stays in its layer: the controller knows a boolean, only Snap Templates knows about tabs (`#types`, data lives in the layer that owns it); sibling paths: both submit handlers gated (`#correctness`, fix sibling paths). Search and Recommendation controllers have no submit handler. Nested AGENTS.md has nothing on tab submit. |
| [`core/touchpoints.yml`](../../docs/skills/core/touchpoints.yml) → `controller_config_option` | Pass | type (`types.ts`), behaviour (controller), docs (controller README), tests (controller + tab manager + config). `defaultConfig` deliberately unchanged (research R5). `docs/SNAP_SEARCH.md` / `TEMPLATES_CONFIG.md` N-A: not an integrator-set option. |
| [`testing/checklist.yml`](../../docs/skills/testing/checklist.yml) | Pass (planned) | Regression test fails without the fix (committed); exact assertions; fake timers restored; spies restored. |
| [`docs-updates/README.md`](../../docs/skills/docs-updates/README.md) | Pass (planned) | Package README changed ⇒ `npm run build:sitemap -- --check` in Verification. |
| [`reference/known-drift.md`](../../docs/skills/reference/known-drift.md) | N-A | No entry covers autocomplete submit or tabs. |

Re-check after Phase 1 design: unchanged, Pass.

## Project Structure

### Documentation (this feature)

```text
specs/001-autocomplete-tab-submit/
├── spec.md · checklists/requirements.md
├── plan.md            # this file
├── research.md        # Phase 0
├── data-model.md      # Phase 1: config field + tab submit state
├── contracts/autocomplete-submit.md
├── quickstart.md      # Phase 1: tests + demo steps
└── tasks.md           # /speckit-tasks
```

### Source Code (repository root)

```text
packages/snap-store-mobx/src/types.ts                                  # + disableSubmit on AutocompleteStoreConfigSettings
packages/snap-controller/src/Autocomplete/AutocompleteController.ts    # gate enterKey + formSubmit; remove stale fallbackQuery
packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts
packages/snap-controller/src/Autocomplete/README.md                    # settings table row
packages/snap-preact/src/Templates/Stores/TabManagerStore.ts           # setSubmit beside setRedirects
packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts      # regression tests (committed) + setSubmit unit tests
packages/snap-preact/src/Templates/SnapTemplates.tsx                   # non-default autocomplete tabs start gated
packages/snap-preact/src/Templates/SnapTemplates.test.tsx
docs/REFERENCE_TABBED_SEARCH.md                                        # "only the active tab submits" note
docs-sitemap.json                                                      # only if build:sitemap reports it stale
```

**Structure Decision**: the 9 files above (plus the sitemap if regenerated). Siblings copied:
`types.ts` ← the `bind` block in the same type; controller gating ← `bind.submit` handling in the same
controller; `TabManagerStore.setSubmit` ← `setRedirects`; tab manager tests ← `describe('redirects')`;
`SnapTemplates.tsx` ← the per-tab `settings` merge in the autocomplete tab loop; config test ← "should
pass custom plugins, action and base settings to autocomplete tab controller configs"; README row ←
`settings.bind.submit`; docs note ← "Matching Autocomplete Tabs to Search Tabs".

## Verification

Gates from [`core/verify.yml`](../../docs/skills/core/verify.yml): `npm run lint && npm run typecheck:tests &&
npm run test:core`, plus `npm run build:sitemap -- --check` (package README changed). How a person will
see it: the demo store steps in [quickstart.md](./quickstart.md), run with `/snap-manual-test`.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Gate set in two places (config time and tab manager) | Controllers bind before `getTabManager()` first runs, so the tab manager alone leaves a start-up window (FR-008) | Creating the tab manager eagerly changes when it searches tabs (research R3) |
| New public config key for internal state | The controller must be told it is gated without knowing about tabs; runtime `config.settings` is the existing channel (redirects) | Reusing `bind.submit` changes a released setting's meaning and needs rebinding (research R2) |
