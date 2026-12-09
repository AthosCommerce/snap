# Research: Only the active autocomplete tab submits the search

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Date**: 2026-12-09

The root cause and fix shape come from the SE-400 ticket comments. The developer and a reviewer both
reproduced the bug and validated the fix locally. This file records the decisions, checked against the
current code, and why the alternatives were rejected. No `NEEDS CLARIFICATION` remains: FR-009 was
resolved in the spec's Clarifications section.

## Current behaviour (verified in code)

- `SnapTemplates.tsx` (autocomplete block, ~L660–712) creates one `AutocompleteController` per
  `autocomplete.tabs` entry. All of them use the same `selector`, so every tab binds to the same input.
  Each tab's URL manager carries a `tab=<param>` global.
- `AutocompleteController.bind()` (~L757–761) attaches `handlers.input.enterKey` when `action` is set, or
  `handlers.input.formSubmit` on the input's form, as long as `settings.bind.submit` is true at bind time.
- `formSubmit` (~L581) and `enterKey` (~L527) both call `e.preventDefault()`, wait for loading, add the
  controller's own `correctedQuery` as `fallbackQuery`, fire `beforeSubmit`, then submit with
  `form.submit()` or `window.location.href = …`. Nothing checks whether the tab is active. N tabs means
  N handlers, N `beforeSubmit` runs and N submissions; the last write wins the hidden input.
- The controller's `addHiddenFormInput` (~L1029) replaces an existing input of the same name. It is only
  called when there **is** a correction, though, so a `fallbackQuery` input left by an earlier submit
  (cancelled `beforeSubmit`, or a page restored from the back/forward cache) is submitted again when the
  current query has no correction. This also happens on non-tabbed autocompletes.
- `TabManagerStore` (snap-preact Templates) already gates inactive tabs for redirects: `setRedirects()`
  runs at construction for every non-active tab and in `setActive()` for the previous and new tab. It
  rewrites `config.settings.redirects`, which the controller reads on every `beforeSubmit`. It doesn't
  gate submission.
- `TemplateStore.getTabManager()` builds the `TabManagerStore` lazily, on the autocomplete's first render,
  and only when there are **2 or more** tabs. For autocomplete, `active` starts as the default tab:
  `urlParam` is only read from search controllers.

## Decisions

### D1 — Gate on a runtime setting: `settings.disableSubmit`

- **Decision**: add `disableSubmit?: boolean` to `AutocompleteStoreConfigSettings`, default `false` and
  left out of `defaultConfig`. `formSubmit` and `enterKey` return immediately when it is true.
- **Rationale**: It follows the existing runtime gate (`settings.redirects`, set by `setRedirects`, read
  on each submit), so the mechanism is extended rather than a parallel one added (Constitution §3).
  The developer chose public and documented (spec Clarifications, Option A).
- **Alternatives rejected**:
  - **Reuse `settings.bind.submit`.** It's only read in `bind()`, so changing it at runtime does nothing.
    Snap Templates would also overwrite the integrator's value, and `TabManagerStore` couldn't tell the
    two apart.
  - **Unbind or rebind listeners on tab switch.** It couples the store to the controller's listener
    lifecycle and races with an in-flight submit. Toggling a flag is simpler and reversible.
  - **A `beforeSubmit` middleware.** It runs after the hidden `fallbackQuery` input is added and after
    `preventDefault`, so it can't stop the leak (ticket implementation note).
  - **An internal, undocumented flag.** Rejected by the developer (Option B).

### D2 — Check the gate first, before `e.preventDefault()`

- **Decision**: the `disableSubmit` check is the first statement in both handlers, ahead of the
  `keyCode` branch in `enterKey`, and ahead of `preventDefault` in both.
- **Rationale**: A gated tab then behaves exactly like an unbound one. It doesn't cancel the event and
  doesn't wait, so the active tab's handler on the same input or form runs normally (FR-007). It also
  avoids a stray `beforeSubmit` and a wasted wait for loading.

### D3 — `TabManagerStore.setSubmit()` beside `setRedirects()`

- **Decision**: a private `setSubmit(tab, enabled)` that sets
  `config.settings.disableSubmit = !enabled`, only for autocomplete controllers. It is called wherever
  `setRedirects` is called: for every non-active tab at construction (and with `true` for the active
  tab), and for the previous and the new tab in `setActive()`.
- **Rationale**: It is the same lifecycle as redirects (§1 precedent), so an "only the active tab acts"
  rule lives in one place. Search controllers don't handle submissions, so they're skipped.
- **Note**: unlike redirects, there's no integrator value to restore, because the setting is documented
  as managed by Snap Templates. So `Tab` gets no new field.

### D4 — SnapTemplates starting gate: non-default tabs start with `disableSubmit: true`

- **Decision**: in the autocomplete tabs loop in `SnapTemplates.tsx`, non-default tabs get
  `settings.disableSubmit: true`, merged after the integrator's tab settings so it can't be overridden by
  accident. The default tab gets nothing.
- **Rationale**: The tab manager only exists after the autocomplete's first render. Before that, a
  shopper can type and press Enter, and every tab would submit (spec edge case, FR-004). The
  autocomplete's starting active tab is the default tab, which matches what `TabManagerStore` sets once
  it exists.
- **Single tab**: there are no non-default tabs and `getTabManager` returns `undefined`, so nothing is
  gated (FR-006).

### D5 — Remove a leftover `fallbackQuery` input when there is no correction

- **Decision**: in `formSubmit`, when the active controller's store has no `correctedQuery`, remove any
  existing hidden `fallbackQuery` input from the form. The `enterKey` path builds a fresh URL from the
  URL manager on each submit, so it needs no change.
- **Rationale**: This is FR-002, scenario 3 of User Story 2, and the reviewer's "gap 2".
- **Scope note**: the leftover-input bug also exists on non-tabbed autocompletes, and this removal
  applies there too. FR-006 is worded to allow this one correction. The only visible difference is that a
  stale correction is no longer resubmitted.

## Testing approach

| Layer | File | What it proves |
|---|---|---|
| Controller | `packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts` | `disableSubmit: true` → `formSubmit`/`enterKey` don't call `preventDefault`, don't add `fallbackQuery`, don't fire `beforeSubmit`, don't submit; read at submit time (toggled after `bind()`); leftover `fallbackQuery` removed when there's no correction |
| Store + real controllers | `packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts` | `setSubmit` state at construction and after `setActive`, alongside the existing `redirects` block. **Regression test (FR-008)**: two real `AutocompleteController`s on one form, one with a correction and one without; with the no-correction tab active, submitting leaves no `fallbackQuery`, both for form submit and for Enter with an action. Fails without the fix |
| Templates | `packages/snap-preact/src/Templates/SnapTemplates.test.tsx` | Non-default autocomplete tabs start with `disableSubmit: true`; the default tab and the non-tabbed controller don't have it set |

`MockClient`'s `mockData.updateConfig({ autocomplete: 'corrected' })` gives a response with a correction
(see the existing "adds fallback query" test). The default autocomplete data has none.
