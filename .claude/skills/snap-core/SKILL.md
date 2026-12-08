---
name: snap-core
description: Change Snap's non-component packages — snap-controller (Search/Autocomplete/Finder/Recommendation controllers, events, middleware, tracking methods), snap-store-mobx (stores, config types), snap-client (endpoints, NetworkCache, transforms), snap-url-manager, snap-event-manager, snap-tracker, snap-toolbox utilities, snap-platforms plugins, or snap-preact/src (Snap, SnapTemplates, RecommendationInstantiator, create/*). Use when adding a config option, event, tracking method, Snap Templates plugin, toolbox utility, client endpoint or store field, or when tracing the search lifecycle.
---

# Core packages

Router into [`docs/skills/architecture/`](../../../docs/skills/architecture/README.md), which is
authoritative for recipes; the rules are [`/AGENTS.md` → Standards](../../../AGENTS.md#standards).
Per Constitution §11 this file points; it does not restate.

Load `snap-conventions` first.

**Pre-flight first** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
process doc's section for this task, or say in one line that it can't be read.

## Read in this order

| # | File | Why |
|---|---|---|
| 1 | [`architecture/README.md`](../../../docs/skills/architecture/README.md) | package map, request lifecycle, events, stores, client, conventions |
| 2 | [`architecture/extending.yml`](../../../docs/skills/architecture/extending.yml) | the touchpoint checklist for this kind of change |
| 3 | the reference file from [`core/copy-from.yml`](../../../docs/skills/core/copy-from.yml) | copy its shape |

Then, as needed:

| Need | File |
|---|---|
| The test | [`testing/recipes.md` §4–8](../../../docs/skills/testing/recipes.md) |
| Snap Templates theming / selectors | [`packages/snap-preact/AGENTS.md`](../../../packages/snap-preact/AGENTS.md) |
| Docs for the change | [`docs-updates/README.md`](../../../docs/skills/docs-updates/README.md) |
| Reproducing against a real implementation | [`setup/snapps.md`](../../../docs/skills/setup/snapps.md) |
| Whether this needs a spec (new controller type, cross-package change, released-surface change) | [`core/spec-driven.md`](../../../docs/skills/core/spec-driven.md) |

## Always

Check sibling controllers for the same change ([`AGENTS.md` → Correctness](../../../AGENTS.md#correctness)),
list new or changed public surfaces for the PR (Constitution §2), and keep imports to packages declared
in the importing `package.json`.
