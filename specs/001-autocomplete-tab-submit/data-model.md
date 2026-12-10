# Data Model: Only the Active Autocomplete Tab Submits (SE-400)

Config and runtime state this feature reads or writes. No store data shapes or API payloads change.

## AutocompleteStoreConfigSettings (config type, `packages/snap-store-mobx/src/types.ts`)

| Field | Type | Required | Default | Rules |
|---|---|---|---|---|
| `disableSubmit` | `boolean` | no | `undefined` (behaves as `false`) | Read on every submit, not at bind time. `true` ⇒ the controller ignores form submits and the Enter key: no `preventDefault`, no hidden inputs, no `beforeSubmit`, no navigation. Managed by Snap Templates for autocomplete tabs; not meant to be set by hand. |

Related, unchanged: `bind.submit` (bind time, integrator opt-out). If `bind.submit` is `false` the
handlers are never attached and `disableSubmit` has no effect.

## Tab (runtime, `TabManagerStore`)

No new fields. Submit state is derived from `TabManagerStore.active`:

| State | `controller.config.settings.disableSubmit` |
|---|---|
| autocomplete tab, active | `false` |
| autocomplete tab, inactive | `true` |
| search tab | not written |

### Transitions

- **Config time** (`createSnapConfig`): default autocomplete tab ⇒ not set; every other autocomplete tab ⇒
  `true`.
- **Tab manager created**: every autocomplete tab is set from whether it is `active`.
- **`setActive(id)`**: previous active ⇒ `true`; newly active ⇒ `false`. No-op when the id is unknown or
  already active (unchanged guard).

## Submission (form path)

| Hidden input | When the submitting controller has a correction | When it has none |
|---|---|---|
| `fallbackQuery` | set to the correction (replaces any existing one) | **removed** if present (new) |
| `tab` | set to the active tab's `param` by the tab manager's `beforeSubmit` hook (unchanged) | same |
