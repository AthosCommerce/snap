# Architecture: the non-component packages

How controllers, stores, the client, URL manager, events, tracker and `Snap` fit together. The package
map and stack summary are in [`/AGENTS.md` → *Architecture*](../../../AGENTS.md#architecture); this page
goes one level deeper. Recipes for **changing** these packages are [`extending.yml`](./extending.yml).
Assistant entry point: `/snap-core` (Claude Code).

## Packages and their reference file

| Package | Owns | Reference to copy |
|---|---|---|
| `snap-controller` | `AbstractController` → Search / Autocomplete / Finder / Recommendation controllers, `QuickviewManager` | `Finder/FinderController.ts` (smallest full lifecycle) or `Search/SearchController.ts` |
| `snap-store-mobx` | MobX stores per controller + sub-stores, Cart, Meta, QuickView; **all controller config types** (`src/types.ts`) | root store `Recommendation/RecommendationStore.ts`; sub-store `Search/Stores/SearchSortingStore.ts` |
| `snap-client` | `Client` + one `API<Paths>` subclass per endpoint (Search, Meta, Products, Recommend, Suggest), transforms, `NetworkCache` | `Client/apis/Meta.ts` |
| `snap-url-manager` | immutable `UrlManager`, translators (Url, QueryString, Noop), `reactLinker` | `Translators/Noop/NoopTranslator.ts` |
| `snap-event-manager` | Koa-style middleware (`EventManager`, `MiddlewareManager`) | n/a |
| `snap-tracker` | `Tracker extends Beacon` (`@athoscommerce/beacon`) | n/a |
| `snap-logger` / `snap-profiler` | namespaced logging / timing | n/a |
| `snap-toolbox` | zero-dep utilities, leaf of the graph (`DomTargeter`, `StorageStore`, `cookies`, `debounce`, `filters`, `getContext`, `url`, `featureFlags`, `version`, …) | `src/until/` (source + test + README) |
| `snap-platforms` | platform plugins under `common/`, `shopify/`, `magento2/`, `bigcommerce/` (conditional `exports`) | `common/src/plugins/pluginScrollToTop.ts` |
| `snap-shared` (private) | `MockData`, `MockClient` test fixtures ([`testing/README.md`](../testing/README.md)) | n/a |
| `snap-preact` (`src/`) | `Snap`, `SnapTemplates`, `SnapHybrid`, `RecommendationInstantiator`, `create/*` factories, `setupEvents` | `create/createSearchController.ts` |

## Request lifecycle (Search)

```
Snap constructor ── getContext → mode → configureSnapFeatures → Logger, Client, Tracker (shared)
   │                 → branch override (athos-preview) → window.athos → setupEvents → QuickviewManager
   └─ controllers: search = eager (createSearchController + DomTargeter per targeter)
                   autocomplete / finder / recommendation = lazy import('./create/…') when a target is found

SearchController constructor
   super() → mergeControllerConfig(defaultConfig, config) → normalise legacy shapes
   → store.setConfig → built-in middleware via eventManager.on(...) → LAST: this.use(config)  (user plugins/middleware)

controller.search()
   init (once: subscribes urlManager → search on change)
   params = urlManager.state ⊕ config.globals ⊕ tracking/personalization
   store.loading = true
   fire beforeSearch {controller, request}         ← middleware may cancel (return false)
   skip if storable params unchanged
   client.search|category(params)                  ← meta + search in parallel, NetworkCache, 429 backoff
   fire afterSearch {controller, request, response}
   store.update(response)                          ← rebuilds every sub-store
   tracker.events[page].render beacon
   fire afterStore
   errors: 429/500 → store.error {code, type: ErrorType, message} → log.error → handleError (tracks + fires 'error')
```

Every `fire` uses the same try/catch: `err.message == 'cancelled'` ⇒ `this.log.warn(...)` and return;
anything else ⇒ `this.log.error(...)` and rethrow. Copy it exactly when adding an event.

**Events**: all controllers fire `init`, `error`, `beforeSearch`, `afterSearch`, `afterStore`. Search /
Autocomplete / Recommendation also fire `addToCart` and `track.product.{impression,clickThrough,addToCart}`.
Search / Autocomplete fire `track.banner.*` and `track.redirect`. Search alone fires `restorePosition`;
Autocomplete alone fires `focusChange` and `beforeSubmit`; Finder alone fires `beforeFind`.
QuickviewManager fires `quickview` on the source controller. Global events (`controller/selectVariantOptions`,
`controller/recommendation/update`) live in `snap-preact/src/setupEvents.ts`, exposed as
`window.athos.on` / `window.athos.fire`.

**Middleware order**: registration order, onion-style (`await next()`), and `return false` cancels.
Built-in middleware is registered before `this.use(config)`, so it wraps user middleware.

## Stores

- `AbstractStore<Config>`: `custom`, `loading`, `loaded`, `config` observable via `makeObservable`;
  `abstract update(data)`. (`error` is **not** observable there.)
- `SearchStore.update()` **rebuilds every sub-store from scratch** each response (Meta, Merchandising,
  Query, Facet, Filter, Result, Pagination, Sorting); `history` and `storage` persist.
- Sub-stores take one parameter object `{ config, services, stores, data: { search, meta } }`.
- List stores `extends Array` with `static get [Symbol.species]() { return Array; }`.
- Item classes call `makeObservable(this, {...})` in their constructor. **Nothing uses
  `makeAutoObservable`**, so follow that.
- MobX is configured once in `snap-preact/src/Snap.tsx`: `useProxies: 'never'`, `isolateGlobalState`,
  `enforceActions: 'never'`. Set observed properties; never replace the observed object
  ([`AGENTS.md` → *Correctness*](../../../AGENTS.md#correctness)).
- `StoreServices = { urlManager, tracker? }`. Sub-stores build per-item URLs through
  `services.urlManager.remove('page').set(...)`.

## Client

- `new Client(globals, config)` throws without `globals.siteId`. One requester per endpoint, each with
  its own `ApiConfiguration`. `search`, `category` and `finder` fetch meta + search in parallel;
  `autocomplete` runs suggest then search; `recommend` batches (`apis/Recommend.ts`, by
  `siteId:batchId`, sorted by `order`).
- `API<Paths>.request` checks `NetworkCache` first (sessionStorage `athos-networkcache`, ttl 5 min,
  **disabled in development mode**), retries 429 with fibonacci backoff (`maxRetry` 8), and throws
  `{ err, fetchDetails }`.
- Host: `https://{siteId}.a[.{subDomain}].athoscommerce.net/v1/...` (Recommend uses `p13n`).
- Request/response shaping lives in `Client/transforms/*`. Snapi models come from
  `@athoscommerce/snapi-types`; Suggest, Recommend, Trending and Products models are local
  (`snap-client/src/types.ts`).

## URL manager

`UrlManager` is immutable: `set`, `merge`, `remove`, `reset`, `withConfig`, `withGlobals` return a new
instance sharing one watcher pool (`detach` makes a fresh pool). `Translator` requires `getCurrentUrl`,
`getConfig`, `serialize`, `deserialize` and `go`. `UrlTranslator` defaults: `q`, `rq`, `tag`, `page`,
`fallbackQuery` as query params; `pageSize`, `sort`, `filter` as hash params. Snap Templates tabs prefix
the per-tab params.

## Tracking

New tracking methods go on the **controller's** `track` object (e.g. `SearchTrackMethods`), not the
Tracker: dedupe through `this.events[responseId]`, `eventManager.fire('track.x.y', {...})`, then
`this.config.beacon?.enabled && this.tracker.events[this.page.type].x({ data, siteId })`. Identifiers
come from `result.mappings.core` ([`AGENTS.md` → *Correctness*](../../../AGENTS.md#correctness)).
`tracker.track.*` is the legacy facade.

## Snap Templates

`SnapTemplates extends Snap`: a `TemplatesStore` (themes via `library.import.theme[extends]()` and
`ThemeStore`) and `createSnapConfig()`, which turns the templates config into a `SnapConfig` (tracker
framework `snap/templates`, controllers per tab, a recommendation instantiator). `createPlugins()`
always adds `backgroundFilters`, `scrollToTop`, `logger`; adds `klaviyoEvents` / `swymWishlist` when
configured; then platform plugins via `switch (templatesStore.platform)`. Config is
`deepmerge(root plugins.X, controller plugins.X)`. Tab plugins do **not** inherit. `custom` plugins need
`unlocked: true`. Theming and selectors: [`snap-preact/AGENTS.md`](../../../packages/snap-preact/AGENTS.md).

## Conventions

| Thing | Convention |
|---|---|
| Classes | `XController`, `XStore`, sub-stores `Search<Thing>Store` / `Autocomplete<Thing>Store`, `XAPI`, `XTranslator` |
| Config types | `XControllerConfig` (snap-controller), `XStoreConfig` / `XStoreConfigSettings` (snap-store-mobx `types.ts`) |
| Event payloads | `XObj` in `snap-controller/src/types.ts` |
| Plugins | `pluginX` / `plugin<Platform>X` with `PluginXConfig = {...} & AbstractPluginConfig`; guard `if (config?.enabled === false) return;` |
| Factories | `createXController` (default export) in `snap-preact/src/create/` |
| Defaults | module-level `defaultConfig`, merged with `mergeControllerConfig` (controllers; keeps plugin/middleware references) or `deepmerge` |
| Layout | one directory per class with its test and, for public classes, a `README.md` |
| Logging | `this.log` (namespaced by controller id); plugins `cntrlr.log.*`; `debug`/`profile`/`dev` print only in development. No `console.*` (existing ones are debt) |
| Profiling | `this.profiler.create({ type: 'event', name, context }).start()` → `.stop()` → `this.log.profile(p)` |
| Errors | `Error('cancelled')` for cancellation; API errors `{ err, fetchDetails }`; `store.error = { code?, type: ErrorType.X, message }`; report through `controller.handleError` |
| Imports | only packages declared in the importing package's `package.json`; `import type` for types (existing violations: `reference/known-drift.md`) |
