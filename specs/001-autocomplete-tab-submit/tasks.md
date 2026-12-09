---
description: "Task list for SE-400: only the active autocomplete tab submits the search"
---

# Tasks: Only the active autocomplete tab submits the search

**Input**: Design documents from `/specs/001-autocomplete-tab-submit/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/autocomplete-settings.md](./contracts/autocomplete-settings.md),
[quickstart.md](./quickstart.md)

**Tests**: **Required, not optional** (Constitution §6, [`AGENTS.md`](../../AGENTS.md#tests)).
[`testing/checklist.yml`](../../docs/skills/testing/checklist.yml) defines done; the archetypes come from
[`testing/recipes.md`](../../docs/skills/testing/recipes.md) (controller test with `MockClient` + services;
store test with real controllers). Assert exact values and the "before" state. No fixed waits (use
`waitFor`), no `it.only`, and names must match the bodies.

**Docs**: [`docs-updates/README.md`](../../docs/skills/docs-updates/README.md), "Controller config option"
row: the controller README plus the tabbed-search reference page.

**Boundary**: the 9 files in the plan's Structure Decision. Touching anything else needs a go-ahead
(constitution Execution Constraint 3). `docs-sitemap.json` only if T017 reports it stale.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: files that *could* change independently. **See Execution: this repo doesn't run them in parallel.**
- **[Story]**: the user story this task belongs to (US1–US4 in [spec.md](./spec.md))
- Every task names an exact file path

## Execution

**One task, one file, then stop and report** (Constitution §8). Don't start the next task until the
previous one is confirmed. **No git or GitHub side effects** unless the developer asks.

As run: T001–T003 went one task at a time; the developer then said "finish it all", so T004–T020 ran
straight through with a report at the end. The work stayed local until the developer asked for the
commit and push (2026-12-09).

---

## Phase 1: Setup

None. The branch and dependencies exist (`feat/SE-400`, `npm ci` done).

## Phase 2: Foundational

The setting and the controller-side gate. Every story depends on these
([`extending.yml#controller_config_option`](../../docs/skills/architecture/extending.yml): type → behaviour → tests).

- [X] T001 Add `disableSubmit?: boolean` to `AutocompleteStoreConfigSettings`, next to `redirects` and
  `bind`, in `packages/snap-store-mobx/src/types.ts` (FR-009: a public setting). Field per data-model.md
  `AutocompleteStoreConfigSettings.disableSubmit`. Don't add it to `defaultConfig` (research D1)
- [X] T002 In `packages/snap-controller/src/Autocomplete/AutocompleteController.ts`, make
  `if (this.config.settings?.disableSubmit) return;` the **first** statement of `handlers.input.enterKey`
  (ahead of the `keyCode` check) and of `handlers.input.formSubmit` (ahead of `e.preventDefault()`).
  Behaviour per contracts/autocomplete-settings.md and data-model.md
  `AutocompleteStoreConfigSettings.disableSubmit` (read on every submit; research D2). Returning before
  `preventDefault` means a gated tab never blocks or delays the active one (FR-007)
- [X] T003 Add a `describe('disableSubmit')` block to
  `packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts`, copying the "adds fallback
  query" and "will submit with fallbackQuery query" tests. It covers:
  - **Form path, disabled**: no hidden `fallbackQuery` input, no `beforeSubmit` fire, no `form.submit`, and
    `event.defaultPrevented === false` (FR-007).
  - **Enter-with-action path, disabled**: no `beforeSubmit`, `window.location.href` unchanged, and the
    event isn't prevented.
  - **Runtime toggle**: set `disableSubmit: true` **after** `bind()` and the next submit is ignored; set it
    back to `false` and the next submit works. Assert the state before each step.

**Checkpoint**: a disabled controller ignores submissions on both paths; with the setting unset,
behaviour is unchanged.

---

## Phase 3: User Story 1 - Search from the active tab uses only that tab's correction (Priority: P1) 🎯 MVP

**Goal**: with Products (no correction) active and Blog (corrected) inactive, submitting produces no
`fallbackQuery`. With a corrected active tab, `fallbackQuery` is that tab's correction (FR-001, FR-002,
FR-004, FR-008).

**Independent check**: quickstart.md §2, steps 1 and 2 (demo store, two tabs through
`window.mergeSnapConfig`).

- [X] T004 [US1] **Write the regression test first (FR-008).** In
  `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`, add a `describe('submit')` block:
  - **Setup**: two real `AutocompleteController`s (extend the file's `createAutocompleteController` helper
    to share one selector) bound to one `<form>` input. One `MockClient` returns a correction
    (`mockData.updateConfig({ autocomplete: 'corrected' })`); the other returns none. Construct
    `TabManagerStore` with the no-correction tab as default.
  - **Act and assert**: type, `search()` both, then dispatch `submit`. Assert no
    `input[name="fallbackQuery"]` in the form, and that the active tab's `beforeSubmit` fired exactly once
    while the inactive tab's never fired (SC-001, SC-003).
  - **Run it now; it must FAIL** (`npx jest packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`).
    Record the failure output for the PR.
- [X] T005 [US1] Add a private `setSubmit(tab, enabled)` beside `setRedirects()` in
  `packages/snap-preact/src/Templates/Stores/TabManagerStore.ts`:
  - **Behaviour**: autocomplete controllers only, sets `config.settings.disableSubmit = !enabled`
    (data-model.md `AutocompleteStoreConfigSettings.disableSubmit`; research D3). Reuse the existing
    config-narrowing pattern (`RedirectableConfig`); no `any`, no new `Tab` field.
  - **Constructor**: call it in the same loop as `setRedirects`: `false` for each non-active tab, `true`
    for the active one.
  - **Check**: T004 now passes.
- [X] T006 [US1] In the same `describe('submit')` block of
  `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`, add tests mirroring
  `describe('redirects')`:
  - **Construction state**: assert the exact `disableSubmit` values (`false` on active, `true` on the rest).
  - **Search tabs**: search-tab controllers are untouched (`disableSubmit` stays `undefined`).
  - **Active tab corrected**: a second regression case where the active tab returns the correction;
    `fallbackQuery` equals that correction string.
- [X] T007 [US1] In `packages/snap-preact/src/Templates/SnapTemplates.tsx`, inside the autocomplete
  `tabs.forEach` loop, give every **non-default** tab `settings.disableSubmit: true`. Merge it after
  `deepmerge(autocompleteControllerSettings, tab.settings || {})` so a tab's own settings can't drop it.
  The default tab and the non-tabbed branch are unchanged (research D4; FR-004)
- [X] T008 [US1] In `packages/snap-preact/src/Templates/SnapTemplates.test.tsx`, copying the existing
  autocomplete `tabs` tests (~L583–640), assert the starting gate:
  - **Two tabs**: the non-default tab's controller config has `settings.disableSubmit === true`; the
    default tab's is `undefined`.
  - **Single tab** (FR-006): `undefined`.
  - **No tabs**: the non-tabbed `autocomplete` controller has `undefined`.

**Checkpoint**: US1 acceptance scenarios 1–3 hold in tests; the T004 regression test is red without
T005 and green with it.

---

## Phase 4: User Story 2 - Switching tabs changes whose correction is used (Priority: P1)

**Goal**: after `setActive`, only the newly active tab submits, with its correction and tab param.
A leftover `fallbackQuery` from an earlier submit is never resubmitted (FR-002, FR-003).

**Independent check**: quickstart.md §2, steps 2 and 3.

- [X] T009 [US2] In `setActive()` of `packages/snap-preact/src/Templates/Stores/TabManagerStore.ts`, call
  `setSubmit(previousTab, false)` and `setSubmit(tabToSelect, true)` next to the matching `setRedirects`
  calls (research D3; data-model.md "Tab submit state" invariant)
- [X] T010 [US2] In the `describe('submit')` block of
  `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`, add:
  - **State after `setActive`**: `disableSubmit` values before and after the switch (previous `true`, new
    `false`), mirroring "moves the enabled redirects along with the active tab".
  - **Two controllers, switch to the corrected tab**: submitting gives `fallbackQuery` equal to its
    correction and a `tab` hidden input equal to its `param` (SC-002).
  - **Switch back**: submitting gives no `fallbackQuery`.
- [X] T011 [US2] In `handlers.input.formSubmit` of
  `packages/snap-controller/src/Autocomplete/AutocompleteController.ts`, when
  `this.store.search.correctedQuery` is falsy, remove any existing hidden `fallbackQuery` input from the
  form (research D5; FR-002; applies to non-tabbed too, per FR-006)
- [X] T012 [US2] In `packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts`, add a test:
  - **Setup**: the form starts with a hidden `fallbackQuery` input. Assert it exists first (the "before"
    state).
  - **Act**: submit a query with no correction.
  - **Assert**: the input is gone. A second assertion covers the corrected case: the input holds the new
    correction, and only one input with that name exists.

**Checkpoint**: US2 scenarios 1–3 hold; T010 fails without T009.

---

## Phase 5: User Story 3 - Both ways of submitting behave the same (Priority: P2)

**Goal**: US1 and US2 also hold for Enter with an `action` configured, including landing on the active
tab's results tab (FR-005).

**Independent check**: quickstart.md §2 with `autocomplete.action` set.

- [X] T013 [US3] In the `describe('submit')` block of
  `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`, add the action-path counterparts of
  T004 and T010:
  - **Setup**: two controllers with `action` set, each URL manager carrying its own `tab` global (as
    `SnapTemplates.tsx` configures).
  - **Assert**: dispatching Enter navigates once, the URL has no `fallbackQuery` while the no-correction
    tab is active, `fallbackQuery` and `tab` are the corrected tab's after `setActive`, and the inactive
    tab's `beforeSubmit` never fires.

**Checkpoint**: both submit paths covered by real-controller tests.

---

## Phase 6: User Story 4 - Sites without tabs see no change (Priority: P2)

**Goal**: non-tabbed and single-tab autocompletes behave as before, apart from the leftover-input
removal (FR-006).

**Independent check**: quickstart.md §2, step 4, and the existing suites passing unedited.

- [X] T014 [US4] Run `npx jest packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts`
  and confirm every **pre-existing** test passes with no edits to its assertions; `git diff` on that file
  shows additions only. Single-tab and no-tab Templates coverage comes from T008. No file change
  expected; if one is needed, stop and report.

**Checkpoint**: SC-004 (no regressions).

---

## Phase 7: Polish & cross-cutting

- [X] T015 [P] Docs: in `packages/snap-controller/src/Autocomplete/README.md`, add a
  `settings.disableSubmit` row under `settings.bind.submit`. Content: ignore submit events while `true`,
  checked on every submit; default `false`; **managed by Snap Templates on tabbed autocompletes, don't set
  manually** (contracts/autocomplete-settings.md → Ownership; FR-009)
- [X] T016 [P] Docs: in `docs/REFERENCE_TABBED_SEARCH.md`, under *Matching Autocomplete Tabs to Search
  Tabs*, add a note: only the active autocomplete tab submits, so its `param` and its spelling correction
  (`fallbackQuery`) are the ones written to the URL; inactive tabs never add theirs (FR-009)
- [X] T017 Run `npm run build:sitemap -- --check`. Only if it reports stale, run `npm run build:sitemap`
  and include `docs-sitemap.json`
- [X] T018 Verify, per [`core/verify.yml`](../../docs/skills/core/verify.yml):
  - **Gates**: `npm run lint`, `npm run typecheck:tests`, `npm run test:core`.
  - **Conditional**: `npm run test --workspace=@athoscommerce/snap-preact` (Templates config) and
    `npm run build:prod` (public type changed).
  - **Regression proof**: with T005, T009 and T011 reverted and the test files kept, the new
    `TabManagerStore` tests fail; restore and confirm green.
  - Record each command's result.
- [X] T019 **Run 2026-12-09 in headless Chrome (puppeteer-core) against the local demo; 17/17 checks, see Verification.** Planned as `/snap-manual-test` (Playwright), which had no browser tool in this session, so the same steps ran as a puppeteer-core script (not committed). Steps: quickstart.md §2. Two tabs via `window.mergeSnapConfig`
  (siteIds from the ticket), both the form and action paths, the URL checked at each step
- [X] T020 Self-review: `/snap-self-review` (base `chore/agentic-harness`, or `develop` after the harness
  merges). Then draft the PR description **as text** with:
  - SE-400 link
  - Interface changes (plan → Public surface: `settings.disableSubmit` added, non-breaking; tabbed submit
    behaviour fixed)
  - `## How to test` from T019
  - Pointer to `specs/001-autocomplete-tab-submit/`

  Committed and pushed (`3c8b07568` on `origin/feat/SE-400`) only once the developer asked for it.

## Dependencies

- **T001 → T002 → T003** (Foundational) block every story.
- **US1**: T004 (red) → T005 (green) → T006 → T007 → T008. T007/T008 are independent of T004–T006.
- **US2**: depends on T005 (same `setSubmit`). T009 → T010; T011 → T012 are independent of T009/T010.
- **US3**: depends on T005 and T009 (switch case).
- **US4**: after T011 (the only change that affects non-tabbed).
- **Polish**: T015 and T016 can be done any time after T002. T017 comes after T015. T018–T020 come last,
  in order.

## Parallel opportunities

Files that could change independently: T007/T008 (`SnapTemplates`) vs T005/T006 (`TabManagerStore`) vs
T011/T012 (controller) vs T015/T016 (docs). **Not run in parallel in this repo**: one task at a time, with
a report after each (Execution).

## Implementation strategy

1. **MVP = Foundational + US1 (T001–T008).** This fixes the reported brixton.com case: no leaked
   correction on the default tab, plus the start-up gate.
2. **+ US2 (T009–T012)**: correct behaviour after tab switches, and no stale `fallbackQuery`.
3. **+ US3 (T013)**: action-path parity proven by tests (the gate already covers it from T002).
4. **+ US4 (T014)**: the regression check.
5. **Polish (T015–T020)**: docs, gates, manual check, self-review, PR text. Commit and push only when the developer asks.

## Verification (2026-12-09)

| Check | Result |
|---|---|
| T004 regression test before the fix | **Failed as expected**: `fallbackQuery` received `"dress"` (the Blog tab's correction) with Products active |
| New tests against the pre-fix source (T005, T007, T009 and T011 reverted, tests kept) | 12 failed: every test of new behaviour. The 4 "unchanged" checks pass either way (replace with current correction, search tabs untouched, single tab, no tabs) |
| `npx jest` on the 3 touched suites, with the fix | 204 / 204 passed |
| `npm run lint` | pass |
| `npm run typecheck:tests` | pass |
| `npm run test:core` | 1 failure in `Snap.test.tsx`, an untouched file with a known fixed-wait flake (seen on the unchanged branch, load average 13+). Re-run with `npx jest --maxWorkers=6`: **225 / 225 suites, 3,822 passed, 2 skipped** (+16 new tests) |
| `npm run test --workspace=@athoscommerce/snap-preact` | 119 / 119 suites, 2,162 passed |
| `npm run build:sitemap -- --check` | up to date (no `docs-sitemap.json` change) |
| `npm run build:prod` | pass |
| Manual (T019): demo store `https://localhost:2222/templates/`, real Chrome, live suggest API with the ticket's catalogs (Products `at3rsm`: no correction; Blog `atp3nr`: "block beanies") | **17/17 checks passed**. Before the fix (simulated by clearing the gate on every tab, as the original code had none): `?q=black+beanies&fallbackQuery=block+beanies&tab=prod`, `beforeSubmit` from both tabs. After the fix, Products active: `?q=black+beanies&tab=prod`, from Products only. Blog active: `fallbackQuery=block+beanies&tab=blog`, from Blog only. Blog then back to Products: no `fallbackQuery`. Leftover hidden input: removed. Enter with an action: same results for both tabs. Non-tabbed `dresss`: `fallbackQuery=dresses`, unchanged. The Blog tab button is disabled for this query (0 results), so Blog was activated through `tabManager.setActive()`, the call the button makes |
| `/speckit-analyze` (run after implementation, 2026-12-09) | No CRITICAL or HIGH findings. Fixed here: stale "no commit" wording (T020, Execution, strategy), FR-007 / FR-009 / SC-001–SC-003 not cited by ID, and T019's tool note. Left as is: SC-005 is a post-release outcome (Brixton follow-up), not buildable work |
| Process notes | `/speckit-clarify` was not run as its own step: the one open question (FR-009, public vs internal) was asked and answered during `/speckit-specify` and is recorded under the spec's Clarifications. Demo Cypress (`npm run test:e2e`) was not run locally: `core/verify.yml` requires it only when rendered output, Cypress commands or the demo change, which this change doesn't. CI runs it on the PR, including `templates/tabbedSearch/tabbedSearch.cy.js` › autocomplete tabs |
