---
description: "Task list for SE-400: only the active autocomplete tab submits"
---

# Tasks: Only the Active Autocomplete Tab Submits (SE-400)

**Input**: Design documents from `/specs/001-autocomplete-tab-submit/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/autocomplete-submit.md](./contracts/autocomplete-submit.md),
[quickstart.md](./quickstart.md)

**Tests**: **Required, not optional** (Constitution §6, [`AGENTS.md`](../../AGENTS.md#tests)).
[`testing/checklist.yml`](../../docs/skills/testing/checklist.yml) defines done;
[`testing/recipes.md`](../../docs/skills/testing/recipes.md) §4 (controller) is the archetype for the
controller, tab manager and config tests.

**Docs**: docs move with the code (§7): controller README row, tabbed search reference note, sitemap check.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: files that *could* change independently. **See Execution: this repo doesn't run them in parallel.**
- **[Story]**: the user story this task belongs to (US1, US2, US3)
- Every task names an exact file path

## Execution

**One task, one file, then stop and report** (Constitution §8). This overrides any `/speckit-…`
instruction to run a whole phase or to launch `[P]` tasks together. Don't start the next task until the
previous one is confirmed.

**No bootstrap tasks.** **No git or GitHub side effects** unless the developer explicitly asks.

---

## Phase 1: Foundational

The config field every story relies on ([`extending.yml#controller_config_option`](../../docs/skills/architecture/extending.yml)).

- [X] T001 Add `disableSubmit?: boolean` to `AutocompleteStoreConfigSettings` beside the `bind` block, with a comment that Snap Templates manages it for autocomplete tabs, in `packages/snap-store-mobx/src/types.ts` (field: `data-model.md` `AutocompleteStoreConfigSettings.disableSubmit`; no `defaultConfig` entry, per research R5)

**Checkpoint**: `npm run typecheck:tests` passes; nothing reads the field yet.

---

## Phase 2: User Story 1 - Submitting sends only what the active tab knows (Priority: P1) 🎯 MVP

**Goal**: one submission per shopper submit, handled by the active tab, carrying only its correction (FR-001 to FR-003, FR-005, FR-007, FR-008).

**Independent check**: quickstart demo step 1: Products active, `black beanies`, Enter ⇒ `?q=black+beanies&tab=prod`.

- [X] T002 [US1] Regression tests for both submit paths, failing on the unfixed code, in `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts` (`describe('submitting autocomplete tabs')`; committed in `1187d4104`)
- [X] T003 [US1] Return at the top of `handlers.input.formSubmit`, and in `handlers.input.enterKey` right after the Enter key check, when `this.config.settings?.disableSubmit` is set: before `e.preventDefault()`, so a gated controller acts as if unbound, in `packages/snap-controller/src/Autocomplete/AutocompleteController.ts` (field: `data-model.md` `AutocompleteStoreConfigSettings.disableSubmit`; contract: `contracts/autocomplete-submit.md`)
- [X] T004 [US1] Controller tests in `packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts`: with `disableSubmit: true`, a form submit is not default-prevented, adds no hidden input, fires no `beforeSubmit` and does not call `form.submit()`; Enter with an action does not navigate or fire `beforeSubmit`; setting it after `bind()` takes effect on the next submit (copy the shape of "can opt out of submit event")
- [X] T005 [US1] Add `setSubmit(tab, enabled)` beside `setRedirects`, applied to autocomplete tabs only, in the constructor (active ⇒ enabled, others ⇒ disabled) and in `setActive` (previous ⇒ disabled, next ⇒ enabled), in `packages/snap-preact/src/Templates/Stores/TabManagerStore.ts` (state: `data-model.md` `Tab` transitions)
- [X] T006 [US1] Tab manager unit tests in `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`, copying `describe('redirects')`: inactive autocomplete tabs are gated on construction, the gate moves with `setActive`, search tab configs are never written. Confirm the three T002 tests now pass
- [X] T007 [US1] Start every non-default autocomplete tab with `disableSubmit: true`, applied after merging `autocomplete.settings` and `tab.settings`, in the autocomplete tab loop of `createSnapConfig` in `packages/snap-preact/src/Templates/SnapTemplates.tsx` (FR-008; field: `data-model.md` `AutocompleteStoreConfigSettings.disableSubmit`)
- [X] T008 [US1] Config tests in `packages/snap-preact/src/Templates/SnapTemplates.test.tsx`, beside "should pass custom plugins, action and base settings to autocomplete tab controller configs": only non-default tabs get `disableSubmit: true`, a `tab.settings.disableSubmit: false` cannot reopen it, and untabbed autocomplete config does not contain the key
- [X] T009 [US1] Add a `settings.disableSubmit` row after `settings.bind.submit` (default `false`; managed by Snap Templates for autocomplete tabs, not meant to be set by hand) in `packages/snap-controller/src/Autocomplete/README.md`

**Checkpoint**: US1 acceptance scenarios 1–3 hold in tests; demo step 1 passes.

---

## Phase 3: User Story 2 - Switching tabs changes what is submitted (Priority: P2)

**Goal**: after a switch, the submit follows the new active tab, with nothing left over from an earlier submit (FR-004, FR-006).

**Independent check**: quickstart demo steps 2–3.

- [X] T010 [US2] In `handlers.input.formSubmit`, when the controller has no corrected query, remove an existing hidden `fallbackQuery` input from the form, in `packages/snap-controller/src/Autocomplete/AutocompleteController.ts` (hidden input: `data-model.md` `Submission` table; research R4)
- [X] T011 [US2] Tab switch test in `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts`: form submit with Blog active leaves `fallbackQuery=dress`; switch to Products and submit again ⇒ no `fallbackQuery` input and one `form.submit()` per submit

**Checkpoint**: US2 scenarios 1–2 hold in tests.

---

## Phase 4: User Story 3 - Sites without tabs see no change (Priority: P3)

**Goal**: untabbed autocomplete behaves as today apart from the stale-input removal (FR-009).

**Independent check**: quickstart demo step 4; existing untabbed submit tests pass unmodified.

- [X] T012 [US3] Untabbed test in `packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts`: a form holding a hidden `fallbackQuery` from an earlier submit, submitted with no correction, ends with no `fallbackQuery` input. Confirm "adds fallback query", "will submit with fallbackQuery query", "can opt out of submit event" pass unmodified (SC-004)

**Checkpoint**: US3 scenarios 1–3 hold.

---

## Phase 5: Polish & cross-cutting

- [X] T013 Docs: after "Submitting from the `ACBlog` tab writes `tab=blog`…", add that only the active autocomplete tab handles a submit, so only its spelling correction is sent as `fallbackQuery`, in `docs/REFERENCE_TABBED_SEARCH.md` (FR-011)
- [X] T014 Sitemap: `npm run build:sitemap -- --check`; regenerate `docs-sitemap.json` only if it reports stale (a package README changed)
- [X] T015 Verify: `npm run lint && npm run typecheck:tests && npm run test:core` ([`core/verify.yml`](../../docs/skills/core/verify.yml))
  - Result 2026-12-10: lint ✓, typecheck:tests ✓, sitemap ✓. `test:core` bails on a load-dependent flake:
    `AutocompleteLayout.test.tsx` › "can set titles" fails in the full parallel run (2 of 2) and passes alone (3 of 3).
    The other 224 suites pass (3,795 tests). The same full run on the base code fails on a different suite
    (`Snap.test.tsx`), so the flakiness predates this change. Not fixed here (one concern per PR).
- [X] T016 Manual: `npm run build`, then the quickstart demo steps 1–5 with `/snap-manual-test` (SC-001 to SC-003)
  - Result 2026-12-10: demo steps 1–5 pass. Also checked on the reporting customer site (its workaround removed
    locally): on its snapp mockup the unfixed code sends `fallbackQuery` in 2 requests and the fix sends 1 request
    without it; on the live storefront via Snapfu (local bundle) Products submits once without `fallbackQuery`
    and a Blog submit carries `tab=blog`.
- [X] T017 Self-review with `/snap-self-review`; draft the PR description with the interface changes from plan.md "Public surface" (new `disableSubmit` key, `beforeSubmit` once per submit with tabs, stale `fallbackQuery` removal). No commit, push or PR unless asked

## Dependencies

- T001 blocks every task that reads `disableSubmit` (T003, T005, T007).
- US1: T003 → T004; T005 → T006 (T006 is where T002 turns green); T007 → T008; T009 after T003.
- US2: T010 → T011; T011 needs T005 (switching).
- US3: T012 needs T010.
- Polish: T013 any time after T003; T014 after T009; T015–T017 last, in order.
- Same-file tasks run in ID order: `AutocompleteController.ts` T003 → T010; `AutocompleteController.test.ts` T004 → T012; `TabManagerStore.test.ts` T006 → T011.

## Parallel opportunities

Marked none: the repo runs one task at a time (Execution). Files that are independent of each other, if
that rule is ever relaxed: `TabManagerStore.ts` (T005), `SnapTemplates.tsx` (T007), `README.md` (T009),
`REFERENCE_TABBED_SEARCH.md` (T013).

## Implementation strategy

MVP is Phase 1 + Phase 2 (US1): it stops the reported leak on both paths and from page load. US2 and US3
are each a small follow-on in files already open. Stop after each task, report, and wait (§8).
