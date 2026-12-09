# Contract: `settings.disableSubmit` on the autocomplete controller config

**Feature**: [spec.md](../spec.md) · **Decision**: spec Clarifications (Option A) · research D1–D2

## Type

```ts
// packages/snap-store-mobx/src/types.ts
export type AutocompleteStoreConfigSettings = {
	// ...existing fields
	disableSubmit?: boolean;
};
```

## Behaviour

| `disableSubmit` | Form submit (input inside a `<form>`, no `action`) | Enter key (`action` configured) |
|---|---|---|
| `false` / unset | As today: `preventDefault`, wait for loading, `fallbackQuery` set from this controller's correction (or **removed** if it has none), `beforeSubmit`, `form.submit()` | As today: `preventDefault`, wait for loading, build the URL (with `fallbackQuery` if corrected), `beforeSubmit`, navigate |
| `true` | Handler returns immediately. No `preventDefault`, no hidden inputs, no `beforeSubmit`, no submit | Handler returns immediately. No `preventDefault`, no `beforeSubmit`, no navigation |

- Read on every submit, so changes after `bind()` take effect on the next submission.
- Independent of `bind.submit`: when `bind.submit` is `false` the handlers are never attached, and
  `disableSubmit` has no effect.
- A controller with `disableSubmit: true` and **no** other controller handling the form lets the browser's
  native form submission proceed, exactly as if submit were unbound.

## Ownership

**Managed by Snap Templates.** On tabbed autocompletes (2+ tabs), Snap Templates sets it on every tab and
changes it whenever the active tab changes. Integrators **should not set it**: a value set by hand on a
tabbed autocomplete is overwritten, and on a non-tabbed autocomplete it turns off Snap's submit handling.

## Documentation

- `packages/snap-controller/src/Autocomplete/README.md`: a settings-table row stating the above, next to
  `settings.bind.submit`.
- `docs/REFERENCE_TABBED_SEARCH.md`: in *Matching Autocomplete Tabs to Search Tabs*, a note that only the
  active autocomplete tab submits, so its `param` and its spelling correction are the ones in the URL.

## Compatibility

An optional field is **added**. Nothing is renamed or removed, defaults are unchanged and existing configs
behave the same, so it is **non-breaking**. No snapfu-library patch step is needed.
