# Testing

How tests are written in Snap, derived from the ~230 Jest files and ~45 Cypress specs in the tree,
not from general Jest practice. **The rules** (bug fixes need a failing test, exact assertions,
nothing left behind) are [`/AGENTS.md` → *Tests*](../../../AGENTS.md#tests) and
[*Testing*](../../../AGENTS.md#testing). This folder is the **how**.

| File | Read when |
|---|---|
| this page | always first: config, shared infrastructure, where a test goes |
| [`recipes.md`](./recipes.md) | writing a test: one skeleton per archetype (component, hook, controller, store, client, URL, toolbox, plugin) |
| [`checklist.yml`](./checklist.yml) | before you finish: definition of done, valid findings, non-findings, anti-patterns already in the tree that must **not** be copied |
| [`e2e.md`](./e2e.md) | component Cypress or demo E2E |
| [`manual.md`](./manual.md) | the demo store map with links, writing a test plan, and Claude running it step by step in a browser |

Assistant entry points: `/snap-unit-tests` (Claude Code) · `/unit-tests` prompt (Copilot).

## Config in one table

| Fact | Where |
|---|---|
| Root runner: `bail: true`, `silent: true`, `projects: packages/snap-*/**/jest.config.js` | `jest.config.json` |
| ts-jest, **transpile-only** (`isolatedModules`), `testEnvironment: jsdom`, `roots: [src]`, `moduleNameMapper` → each package's `src/` | `jest.base.config.json` |
| snap-preact: `roots: [src, components/src]`, React→Preact aliases, CSS mock, **the only setup file** (`components/src/setupTests.ts`: jest-dom + `ResizeObserver` polyfill) | `packages/snap-preact/jest.config.js` |
| `node` environment: `snap-event-manager`, `snap-preact/eslint` (RuleTester `*.test.cjs`), and one per-file docblock in `snap-client/src/Client/integration.node.test.ts` | per-package configs |
| snap-platforms roots: `common/src`, `bigcommerce/src`, `magento2/src`, `shopify/src` | `packages/snap-platforms/jest.config.js` |
| **No coverage thresholds** anywhere; coverage is report-only (`npm run test:coverage`) | `jest.config.json` |
| Type gate for tests (and `*.stories.tsx`): `npm run typecheck:tests` | `tsconfig.test.json` |

**jest-dom matchers (`toHaveClass`, `toBeInTheDocument`, …) exist only in snap-preact.** Other packages
assert with plain Jest matchers.

## Shared infrastructure: `@athoscommerce/snap-shared`

Import from `'@athoscommerce/snap-shared'`. Never build response JSON by hand when a fixture exists.

**`MockData`** (`packages/snap-shared/src/MockData/MockData.ts`) loads fixtures from
`src/MockData/<type>/<siteId>/<file>.json`.

| Call | Returns |
|---|---|
| `new MockData()` | defaults: `siteId '8uyt2m'`, every type `'default'`, meta `'meta'` |
| `new MockData({ siteId: 'ga9kq2', search: 'hierarchy' })` | another site / dataset |
| `.searchMeta(file?)` | `{ meta, search }`, the input every search store wants |
| `.autocompleteMeta(file?)` · `.meta()` · `.search(file?)` · `.autocomplete(file?)` · `.trending()` | single responses |
| `.recommend({ profileFile, resultsFile })` | `{ meta, profile, results, responseId }` |
| `.updateConfig({...})` (chainable) · `.resetConfig()` | switch datasets |

Fixtures: `search/8uyt2m` (35 files: `default`, `dress`, `filtered`, `dym`, …), `search/ga9kq2`
(13: `hierarchy`, `wheel`, …), `autocomplete/8uyt2m` (`default`, `ac.query.dress`, `redirect`),
`meta/<site>/meta.json` (+ `ac.meta`, `priceBuckets`), `recommend/{profile,results}/8uyt2m`,
`trending/8uyt2m`. File naming: `query.{query}.json`. **Adding a fixture** means dropping a captured
API response into the right folder. Keep it minimal and name it after what it exercises.

**`MockClient`** (`packages/snap-shared/src/MockClient/MockClient.ts`) is `class MockClient extends Client`,
`new MockClient(globals, config?, { delay? })`. It returns MockData for `meta`, `search`, `category`,
`finder`, `autocomplete`, `recommend` and `trending`, and **ignores request params**. Switch the response
with `client.mockData.updateConfig({ search: 'wheel' })` before the call. `mockData.siteId` comes
from `globals.siteId`, which is why controller tests use `{ siteId: 'ga9kq2' }` for ga9kq2 fixtures.

**Network** has no global mock:

1. `import 'whatwg-fetch';` as the **first line** of any suite that touches the client or the beacon.
2. `jest.spyOn(global.window, 'fetch').mockImplementation(() => Promise.resolve({ status: 200, json: () => Promise.resolve({}) } as Response));`
   per test in client tests (then `mockReset()`), or at module scope in controller tests to silence
   the beacon.
3. Or inject `fetchApi: jest.fn(...)` through client config.

Client suites stub `window.performance.getEntriesByType` in `beforeAll`. Storage is stubbed through
`Storage.prototype.setItem/getItem` and restored in `afterAll`.

## Where a test goes and what it is called

- `X.test.ts(x)` **next to** `X.ts(x)`. Variants use dotted suffixes: `integration.test.ts`,
  `*.node.test.ts`, `*.fuzz.test.ts`, `mergeProps.selectors.test.ts`. Exceptions: `snap-preact/eslint/tests/*.test.cjs`
  and the Cypress suites.
- `describe('<Name> Component' | '<Name> Store' | 'Search Controller' | '<platform>/<plugin>')`, with
  nested `describe('styled' | 'native' | '<X> lang works')`.
- Always `it(...)`, never `test(...)`. Titles are lowercase present tense: `it('can disableStyles')`,
  `it('renders the active page')`, `it('has results after search method called')`.
- `beforeEach` resets config, a **uuid controller id** (`uuidv4().split('-').join('')`, which keeps
  storage keys unique), storage and `document.body.innerHTML`.
- Prefer `jest.spyOn` (57 files) to `jest.mock` (7, all snap-preact). Restore spies with
  `mockRestore` / `jest.restoreAllMocks()`.
- Suites needing more than 5s call `jest.setTimeout(10000)` **in-file**. That is deliberate, because
  `testTimeout` is global-only.

## Running

```bash
npx jest packages/snap-preact/components/src/components/Molecules/Checkbox   # one file / folder, from the repo root
npm run test --workspace=@athoscommerce/snap-store-mobx                        # one package
npm run typecheck:tests                                                         # Jest will NOT catch type errors
npm run test:core                                                               # everything, bail on first failure
```

`npm run test --workspace=@athoscommerce/snap-preact` does **not** run the `eslint/tests/*.test.cjs`
RuleTester suites; `npm run test:core` does.
