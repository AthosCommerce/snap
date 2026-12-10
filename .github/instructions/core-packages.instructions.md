---
applyTo: "packages/snap-controller/**,packages/snap-client/**,packages/snap-store-mobx/**,packages/snap-url-manager/**,packages/snap-event-manager/**,packages/snap-tracker/**,packages/snap-logger/**,packages/snap-profiler/**,packages/snap-toolbox/**,packages/snap-platforms/**"
---

# Core packages: review checklist

Condensed from root `AGENTS.md` *Standards* (authoritative) and `docs/skills/architecture/`.
Findings on added or changed lines only.

## Controllers and events
- New event fires use the standard try/catch: `err.message == 'cancelled'` → `this.log.warn` and return; anything else → `this.log.error` and rethrow. Payload type `XObj` in `snap-controller/src/types.ts`.
- Built-in middleware is registered before `this.use(config)`; keep that order.
- Config defaults live in the module `defaultConfig`, merged with `mergeControllerConfig`. Option types live in `snap-store-mobx/src/types.ts`.
- **Sibling controllers**: a fix or option in Search usually applies to Autocomplete / Recommendation (and Finder). Ask when the PR changes only one.
- Tracking methods live on the controller `track` object, are deduped per `responseId`, sit behind `config.beacon?.enabled`, and take identifiers from `result.mappings.core` (`uid`, `parentId`, `sku`), never `result.id` or attributes. Child fields are omitted when the variant is unknown.
- Errors go through `this.log` and `handleError`, keeping the original error.

## Stores (MobX)
- Set observed properties; don't replace the observed object.
- `makeObservable(this, {...})` in constructors; the repo doesn't use `makeAutoObservable`.
- Stores don't mutate each other; plugin-only data stays off core stores (`AbstractStore`, `result.custom`).
- `SearchStore.update()` rebuilds sub-stores, so state that must persist goes in `history` / `storage` or the controller.

## Client
- New endpoints subclass `API<Paths>`, add their paths to `ClientConfig`, add a `MockClient` override and fixture in `snap-shared`, and test the exact request URL.
- Don't bypass `NetworkCache` or the 429 backoff.

## Toolbox
- Zero dependencies (the leaf of the graph). Each utility has its own folder with a test and a `README.md`, is exported from `src/index.ts`, and is registered in `docs/documents.js` (then regenerate the sitemap).

## Platforms
- Plugin guard `if (config?.enabled === false) return;` plus the controller-type check. Config type is `PluginXConfig = {...} & AbstractPluginConfig`. Export it aliased from `<platform>/src/index.ts`, and document it in that platform's README.

## Everywhere
- Imports only from packages declared in this package's `package.json`; `import type` for type-only imports; no relative imports into another package; never import from the package's own entry point.
- `0` is a valid number (compare to `undefined` / `Number.isFinite`).
- Guard what can be missing (meta facets by field, optional config), not what can't.
- New or changed public options, methods, events or exports are listed in the PR description and documented in the package README / `docs/*.md`.
