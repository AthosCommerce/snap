# Cypress: component tests and demo E2E

Rules and traps: [`/AGENTS.md` → *Testing* and *Cypress traps*](../../../AGENTS.md#cypress-traps).
Both suites need `packages/*/dist`, so run `npm run build` first.

## Component suite (`packages/snap-preact/components/tests/`)

| Fact | Value |
|---|---|
| Config | `components/tests/cypress.config.js`: react framework, webpack from `../webpack.config`, 1280×960, no video |
| Run | `npm run build && npm run test:e2e:components` |
| Specs | `components/tests/cypress/component/molecules/*.cy.tsx` (`recommendation`, `bundleRecommendation`, `carousel`, `swatches`, `variantSelection`) |
| Fixtures | `components/tests/cypress/fixtures/{meta,profile-default,profile-bundle,recommend-results-default,results-bundle}.json` |
| Support | `support/component.js` registers `cy.mount`; `support/custom.js` ignores `Failed To Fetch` uncaught exceptions |
| Imports | component source relatively, `@athoscommerce/*` from **dist** (no source aliases) |

Use it for behaviour that needs a real browser layout: carousels, intersection-driven impressions,
swatch overflow. Everything else belongs in Jest. Shape (`recommendation.cy.tsx`):

```tsx
before(() => {
	cy.intercept('*meta*', meta);
	cy.intercept('*recommend*', results);
	cy.intercept('*profile*', profile);
});
before(async () => {
	await controller.search(); // a genuine await, so async is fine here
});
it('tracks impressions', () => {
	mount(<Recommendation controller={controller} speed={0} lazyRender={{ enabled: false }} />);
	cy.get('@impression', { timeout: 6000 }).its('callCount').should('eq', 5);
});
```

## Demo E2E (`packages/snap-preact-demo/tests/`)

| Fact | Value |
|---|---|
| Config | `tests/cypress.config.js`: `defaultCommandTimeout: 12000`, **`testIsolation: false`** |
| Run | `npm run build && npm run test:e2e:demo` (boots the dev server through `start-server-and-test`) |
| Iterate | `cd packages/snap-preact-demo && npm run dev`, then `npx cypress run --project tests --spec tests/cypress/e2e/<path>.cy.js` |
| Specs | `tests/cypress/e2e/{search,autocomplete,finder,recommendation,email,hybrid,tracking,core,templates/**}/*.cy.js` (plain JS) |
| Intercepts | global `beforeEach` in `support/e2e.js` aliases API calls (`@search`, `@autocomplete`, `@category`, which pass through) and stubs every beacon POST (`@beacon/search/render`, …) |
| Commands | `support/commands.js`: `cy.snapController(id = 'search', { settle: 450, … })`, `addScript(s)`, `addLocalSnap`, `waitForBundle`, `waitForIdle`, `waitForRecsReady` |
| Per-test config | `cy.on('window:before:load', (win) => { win.mergeSnapConfig = {...} })` before `cy.visit` |

```js
describe('Pagination', () => {
	beforeEach(() => {
		cy.on('window:before:load', (win) => {
			win.mergeSnapConfig = { controllers: { search: [{ config: { settings: { infinite: undefined } } }] } };
		});
		cy.visit('https://localhost:2222/');
	});

	it('can paginate', () => {
		cy.snapController().then(({ store }) => {
			cy.get('.ss__pagination .ss__pagination__page--active:first').should('have.text', '1');
			cy.get('.ss__pagination:first .ss__pagination__page--next').click();
			cy.get('.ss__pagination .ss__pagination__page--active:first').should('have.text', '2');
		});
	});
});
```

- Wait on **aliases** (`cy.wait('@search')`, `cy.wait('@beacon/search/render')`), never on milliseconds.
- `cy.snapController()` also lets the page settle. Don't shorten its `settle` default; it passes
  locally and fails on CI.
- With `testIsolation: false`, state carries between tests. After touching `support/commands.js`,
  run the **whole** demo suite.
- Template-style specs start with a `config = { url, selectors }` block and a `Setup › has valid config`
  test; a missing selector skips tests rather than failing.
