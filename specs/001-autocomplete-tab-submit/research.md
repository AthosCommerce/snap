# Research: Only the Active Autocomplete Tab Submits (SE-400)

Phase 0 of [plan.md](./plan.md). Each decision cites the code it was checked against.

## R1. Where the leak comes from

- **Finding**: every autocomplete tab is its own `AutocompleteController`, created by
  `createSnapConfig` in `packages/snap-preact/src/Templates/SnapTemplates.tsx` with the same `selector`
  (one per entry of `autocomplete.tabs`). `bind()` in
  `packages/snap-controller/src/Autocomplete/AutocompleteController.ts` attaches `handlers.input.enterKey`
  (when `action` is set) or `handlers.input.formSubmit` (when the input is in a form) on every one of them.
  Both handlers call `e.preventDefault()`, add their **own** `store.search.correctedQuery` as
  `fallbackQuery`, fire `beforeSubmit` and then submit (`form.submit()` or `window.location.href = …`).
- **Effect**: N tabs ⇒ N submissions per shopper submit, and the form path collects a `fallbackQuery`
  hidden input from whichever tab has a correction. Reproduced on the demo (manual run) and by the
  committed tests in `TabManagerStore.test.ts` (2 submissions; `/search?q=dresss&fallbackQuery=dress`
  from the inactive tab).

## R2. Gating mechanism

- **Decision**: a controller setting `settings.disableSubmit` (boolean), read **at submit time** as the
  first thing each submit handler does, before `e.preventDefault()`. A gated controller then behaves exactly
  like one with no submit handler: it adds nothing, fires no `beforeSubmit`, and leaves the event to the
  active tab.
- **Rationale**: the store config object is shared with the controller, so a value written at runtime is
  seen on the next submit with no rebinding. This is how `settings.redirects` already works for tabs
  (`TabManagerStore.setRedirects` writes `controller.config.settings.redirects` and the controller reads it
  when the response arrives).
- **Alternatives considered**:
  - *Reuse `settings.bind.submit`*: it is read only in `bind()`, so a tab that starts gated never gets the
    handler attached and cannot submit once it becomes active. Making it live would need a rebind on every
    tab switch (`bind()` also re-applies `initializeFromUrl` and listeners) and would overwrite the
    integrator's opt-out, which the tab manager would then have to save and restore. Rejected: changes the
    meaning of a released setting and costs more than it saves.
  - *Cancel inactive tabs in `beforeSubmit` middleware*: `formSubmit` adds the `fallbackQuery` input
    **before** `beforeSubmit` fires, so the leak has already happened; cancelling also logs a warning on
    every submit. Rejected.
  - *Let the controller ask the tab manager*: `snap-controller` cannot import from `snap-preact`
    (AGENTS.md, Dependencies and imports), and the controller has no notion of tabs. Rejected.

## R3. Who flips the setting, and when (FR-006, FR-008)

- **Decision**:
  1. `TabManagerStore.setSubmit(tab, enabled)` beside `setRedirects`, called for every autocomplete tab in
     the constructor (active ⇒ enabled, others ⇒ disabled) and in `setActive` (previous ⇒ disabled,
     next ⇒ enabled). Search tabs are skipped: they have no submit handler.
  2. `createSnapConfig` starts every **non-default** autocomplete tab with `disableSubmit: true`, applied
     after merging `autocomplete.settings` and `tab.settings` so configuration cannot reopen the gap.
- **Rationale**: the tab manager is created lazily by `TemplatesStore.getTabManager()`, called from
  `TemplateSelect` when the autocomplete template first renders. The controllers are bound to the input
  before that, so without step 2 a shopper who submits before the dropdown first renders would still send
  every tab's submission. On page load the active autocomplete tab is always the default one (the tab
  manager only reads the URL `tab` param from search controllers), so step 2 matches what step 1 will set.
- **Alternative considered**: create the tab manager eagerly in `SnapTemplates`. Rejected: it changes when
  `TabManagerStore` starts searching tabs (its constructor searches search tabs) and is a larger, riskier
  change than one setting at config time.

## R4. Stale `fallbackQuery` (FR-004, clarification Q1)

- **Decision**: in `formSubmit`, when the submitting controller has no correction, remove any hidden
  `fallbackQuery` input already in the form. This applies to untabbed autocomplete too (clarification Q1).
- **Finding for the Enter path**: `enterKey` builds `actionUrl` from the controller's detached URL manager
  with `set()`, which returns a new instance. Nothing persists between submits, so there is no stale value
  on that path; no change needed there.

## R5. Public surface (FR-011, clarification Q2)

- **Decision**: `disableSubmit` is added to `AutocompleteStoreConfigSettings` in
  `packages/snap-store-mobx/src/types.ts`. That type is public (and is the type of `autocomplete.settings`
  and per-tab `settings` in Snap Templates), so the key is a new, non-breaking public surface. It is
  documented in the controller README as **managed by Snap Templates for autocomplete tabs, not to be set
  by hand**. No default is added to `defaultConfig`; `undefined` behaves as `false`, so existing configs
  and config snapshots are unchanged.
- **Integrator-visible behaviour change**: with tabs, `beforeSubmit` now fires once per submit (active tab)
  instead of once per tab. Called out in the PR.

## R6. Precedent (Constitution §1)

- `TabManagerStore.setRedirects` and the `redirects` tests in `TabManagerStore.test.ts`
  ("disables redirects on inactive autocomplete tabs") for the tab manager part.
- `settings.bind.submit` in `AutocompleteController` and its README row for the controller setting and
  its documentation.
- `copy-from.yml` lists `Search/SearchController.ts` as the controller precedent and
  `Search/README.md` for the README; here the closer sibling is the autocomplete controller itself.
