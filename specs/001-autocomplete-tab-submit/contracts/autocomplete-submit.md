# Contract: Autocomplete submit gating

Public surface added by this feature. Field rules live in [data-model.md](../data-model.md); this page
states the observable contract.

## `AutocompleteStoreConfigSettings.disableSubmit?: boolean` (added, non-breaking)

```ts
// packages/snap-store-mobx/src/types.ts
export type AutocompleteStoreConfigSettings = {
	// …existing fields
	disableSubmit?: boolean;
};
```

Given a bound `AutocompleteController` with `settings.disableSubmit === true`:

| Trigger | Contract |
|---|---|
| `submit` event on the input's form (no `action`) | The handler returns immediately: `defaultPrevented` stays `false`, no hidden input is added or removed, `beforeSubmit` is not fired, `form.submit()` is not called by this controller. |
| `keydown` Enter on the input (`action` set) | Same: no `preventDefault`, no `beforeSubmit`, `window.location.href` is not assigned by this controller. |
| Value changed after `bind()` | Takes effect on the next submit; no rebind needed. |

Given `disableSubmit` falsy: submit behaviour is unchanged, except the form path now **removes** a hidden
`fallbackQuery` input when the controller has no corrected query.

## `TabManagerStore` (internal to Snap Templates)

- On construction and on every `setActive`, the active autocomplete tab's controller has
  `disableSubmit: false` and every other autocomplete tab's controller has `disableSubmit: true`.
- Search tab controllers are never written.

## Snap Templates config (`createSnapConfig`)

- With `autocomplete.tabs`, every non-default tab's controller config has `settings.disableSubmit: true`,
  regardless of `autocomplete.settings` or `tab.settings`. The default tab's config does not set it.
- Without tabs, the setting is not written.

## Documentation

- Controller README settings table: `settings.disableSubmit`, default `false`, described as managed by
  Snap Templates for autocomplete tabs and not meant to be set by hand.
- `docs/REFERENCE_TABBED_SEARCH.md`: only the active autocomplete tab handles a submit, so only its
  correction is sent as `fallbackQuery`.
