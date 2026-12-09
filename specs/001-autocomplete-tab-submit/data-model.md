# Data Model: Only the active autocomplete tab submits the search

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

No store, API or persisted data changes. One config shape gains a field, and one piece of runtime state
gets a defined lifecycle.

## AutocompleteStoreConfigSettings (snap-store-mobx `types.ts`)

| Field | Type | Default | Read when | Written by |
|---|---|---|---|---|
| `disableSubmit` *(new)* | `boolean \| undefined` | `undefined` (falsy). Not added to `AutocompleteController`'s `defaultConfig` | At the start of **every** `formSubmit` / `enterKey` call | Snap Templates only: `SnapTemplates.tsx` at creation, `TabManagerStore.setSubmit()` at runtime |

Sibling fields with a related role, unchanged:

- `bind.submit`: read once in `bind()`; decides whether the handlers are attached at all.
- `redirects.{merchandising,singleResult}`: read in `beforeSubmit`; rewritten at runtime by
  `TabManagerStore.setRedirects()`. This is the precedent `disableSubmit` follows.

The type lives once, on `AutocompleteStoreConfigSettings` (§4 "one home per type"). Snap Templates' tab
`settings` and `autocomplete.settings` reuse that type, so the field reaches them with no extra typing.

## Tab submit state (runtime)

Applies only to autocomplete tab controllers, and only when there are 2 or more tabs.

```
                 SnapTemplates creates controllers
                 ├── default tab      → disableSubmit unset   (submits)
                 └── non-default tabs → disableSubmit = true  (gated)
                                │
        autocomplete first render → TemplateStore.getTabManager() → new TabManagerStore
                 ├── active (= default tab) → disableSubmit = false
                 └── every other tab        → disableSubmit = true
                                │
        shopper picks a tab → TabManagerStore.setActive(id)
                 ├── previous active → disableSubmit = true
                 └── new active      → disableSubmit = false
```

**Invariant**: at most one autocomplete tab controller has `disableSubmit` falsy at any time, and it is
the active tab (FR-001, FR-003, FR-004).

## Hidden form inputs on submit (form path, no `action`)

| Input | Before | After |
|---|---|---|
| `fallbackQuery` | Added or replaced by **every** tab that has a correction; left in place when the current query has none | Added or replaced by the **active** tab only; **removed** when the active tab has no correction (D5, also applies to non-tabbed) |
| `tab` | Added or updated by `TabManagerStore`'s `beforeSubmit` middleware with the active tab's param | Unchanged. It now runs once, from the active tab, instead of once per tab |
