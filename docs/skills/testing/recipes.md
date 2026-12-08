# Test recipes: one skeleton per archetype

Copy the **reference file** for the archetype, not these excerpts. The excerpts show the shape so
you know what you are looking for. Shared infrastructure (MockData, MockClient, fetch) is in
[`README.md`](./README.md). What must be asserted is in [`checklist.yml`](./checklist.yml).

| Archetype | Reference file(s) | Count |
|---|---|---|
| [Component](#1-component-snap-preactcomponentssrc) | `packages/snap-preact/components/src/components/Molecules/Checkbox/Checkbox.test.tsx` · `Atoms/Button/Button.test.tsx` | 102 |
| [Store-backed component](#2-store-backed-and-controller-backed-components) | `Molecules/Pagination/Pagination.test.tsx` · `Organisms/Facet/Facet.test.tsx` · `Organisms/Results/Results.test.tsx` | |
| [Controller-backed component](#2-store-backed-and-controller-backed-components) | `Organisms/Autocomplete/Autocomplete.test.tsx` | |
| [Hook](#3-hook) | `components/src/hooks/useLang.test.tsx` (pure) · `useCreateController.test.tsx` (stateful probe) | 7 |
| [Controller](#4-controller-snap-controller) | `packages/snap-controller/src/Search/SearchController.test.ts` | 10 |
| [Platform plugin](#5-platform-plugin-snap-platforms) | `packages/snap-platforms/common/src/plugins/pluginBackgroundFilters.test.ts` | 24 |
| [Store](#6-store-snap-store-mobx) | `packages/snap-store-mobx/src/Search/SearchStore.test.ts` · `Search/Stores/SearchPaginationStore.test.ts` | 23 |
| [Client / API](#7-client-snap-client) | `packages/snap-client/src/Client/apis/Search.test.ts` · `Client/integration.node.test.ts` | 16 |
| [URL manager](#8-url-manager-tracker-event-manager-toolbox) | `packages/snap-url-manager/src/Translators/QueryString/QueryStringTranslator.test.ts` · `UrlManager/UrlManager.test.ts` | 5 |
| [Toolbox utility](#8-url-manager-tracker-event-manager-toolbox) | `packages/snap-toolbox/src/debounce/debounce.test.ts` (fake timers) | 18 |
| [Snap / create functions](#4-controller-snap-controller) | `packages/snap-preact/src/Snap.test.tsx` · `src/create/createSearchController.test.ts` | |
| ESLint rule | `packages/snap-preact/eslint/tests/*.test.cjs` (RuleTester, node env) | 5 |

---

## 1. Component (`snap-preact/components/src`)

A component test file has a fixed set of blocks. Include each one the component supports:

| Block | Asserts | Present in |
|---|---|---|
| `renders` | root `.ss__<block>` in the document; styled ⇒ emotion adds a class (`classList.length` 2) | all |
| one `it` **per prop** | the behaviour: rendered text/href/class/attribute, callback called **with exact args** | all |
| `can disableStyles` | `classList.length` is 1 | 64 files |
| theme trio | `is themeable with ThemeProvider` · `is themeable with theme prop` · `is themeable and theme prop overrides ThemeProvider` | 68 files |
| `<X> lang works` | loop of `langOptions × langObjs` (string, `jest.fn` function, HTML string) asserting `[ss-lang=<option>]` attributes | 33 files |
| a11y | `toHaveAttribute(A11Y_ATTRIBUTE)`, and its absence with `disableA11y`; keyboard via `userEvent.tab()` / `userEvent.keyboard('{Enter}')` | |
| `styled` / `native` | the same assertions under `native` for components that support it | |

```tsx
import { h } from 'preact';
import { render, waitFor } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';

import { Checkbox } from './Checkbox';
import { ThemeProvider } from '../../../providers';
import { A11Y_ATTRIBUTE } from '../../../hooks/useA11y';

const globalTheme = { components: { checkbox: { className: 'global-theme-class' } } };
const propTheme = { components: { checkbox: { className: 'props-theme-class' } } };

describe('Checkbox Component', () => {
	describe('styled', () => {
		it('renders', () => {
			const rendered = render(<Checkbox />);
			const checkboxElement = rendered.container.querySelector('.ss__checkbox');
			expect(checkboxElement).toBeInTheDocument();
			expect(checkboxElement?.classList.length).toBe(2);
		});

		it('fires onClick with the event and toggles aria-checked', async () => {
			const onClick = jest.fn();
			const rendered = render(<Checkbox onClick={onClick} />);
			const checkboxElement = rendered.container.querySelector('.ss__checkbox')!;
			expect(checkboxElement.getAttribute('aria-checked')).toBe('false'); // the "before" state
			await userEvent.click(checkboxElement);
			expect(onClick).toHaveBeenCalledTimes(1);
			await waitFor(() => expect(checkboxElement.getAttribute('aria-checked')).toBe('true'));
		});

		it('is themeable and theme prop overrides ThemeProvider', () => {
			const rendered = render(
				<ThemeProvider theme={globalTheme}>
					<Checkbox theme={propTheme} />
				</ThemeProvider>
			);
			const checkboxElement = rendered.container.querySelector('.ss__checkbox');
			expect(checkboxElement).toHaveClass(propTheme.components.checkbox.className);
			expect(checkboxElement).not.toHaveClass(globalTheme.components.checkbox.className);
		});
	});
});
```

House conventions:

- **Query by classname**: `rendered.container.querySelector('.ss__block__element--modifier')`
  (81 files). Classnames are public interface, so asserting them is meaningful. `screen` is unused;
  name the render result `rendered`. Never select on emotion-generated classnames.
- **Interaction**: `userEvent` (49 files) with `await`. `fireEvent` only where the precedent file already
  uses it (Image, Gallery, Slideshow, SearchInput).
- **Async DOM** (MobX reactions, effects): `await waitFor(() => expect(...))`. `act` is rare (3 files).
- **Styles from props**: `getComputedStyle(el).color` etc. (38 files).
- **Fake timers**: wrap the test in `try { ... } finally { jest.runOnlyPendingTimers(); jest.useRealTimers(); }`,
  use `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })` and `await jest.advanceTimersByTimeAsync(n)`.
  Reference: `Molecules/Result/Result.test.tsx` (`can render addToCart button`).
- `import { h } from 'preact'` stays at the top even though the JSX runtime does not need it. Every
  component test has it.

## 2. Store-backed and controller-backed components

**Store-backed** (Pagination, Facet, Results, Sortby, …): build the sub-store directly from
MockData. No controller is needed.

```ts
const data = new MockData().searchMeta();
const paginationStore = new SearchPaginationStore({
	config: { id: 'search' },
	services: { urlManager: new UrlManager(new UrlTranslator()) },
	data: { search: data.search, meta: data.meta },
});
```

Pick facets by field from `mockData.search().facets`. A controller dependency the component only
calls can be a plain object stub with a commented ignore: `// @ts-ignore - only addToCart is used`.

**Controller-backed** (Autocomplete, Recommendation templates): use a real controller from the
`create*` functions with a `MockClient`.

```tsx
import { createAutocompleteController } from '../../../../../src/create'; // the precedent; see checklist.yml anti_patterns

describe('Autocomplete Component', () => {
	jest.setTimeout(10000);
	const globals = { siteId: '8uyt2m' };
	const clientConfig = { globals: { siteId: '8uyt2m' } };
	let acConfig: AutocompleteControllerConfig;

	const mockClient = new MockClient(globals, {});
	mockClient.mockData.updateConfig({ meta: 'ac.meta' });

	beforeEach(() => {
		document.body.innerHTML = '<div><input type="text" class="athos-ac"><div id="target"></div></div>';
		acConfig = { id: uuidv4().split('-').join(''), selector: 'input.athos-ac', settings: { trending: { limit: 5 } } };
		mockClient.mockData.updateConfig({ autocomplete: 'default' });
	});

	it('does not render if input have not been focused', async () => {
		const controller = createAutocompleteController({ client: clientConfig, controller: acConfig }, { client: mockClient });
		await controller.bind();
		const rendered = render(<Autocomplete controller={controller} input={controller.config.selector} />);
		expect(rendered.container.querySelector('.ss__autocomplete')).not.toBeInTheDocument();
	});
});
```

Reference:
`Organisms/Autocomplete/Autocomplete.test.tsx`.

## 3. Hook

No test uses `renderHook`. Pick by what the hook does:

| Hook kind | Shape | Reference |
|---|---|---|
| Pure (no Preact hooks inside) | call it directly and `toEqual` the result | `hooks/useLang.test.tsx` |
| Depends on another module | `jest.mock('./dependency')` + direct call | `hooks/useLayoutOptions.test.tsx` |
| **Stateful** (uses `useState`/`useEffect`) | a `HookProbe` component that reports the value through `useEffect(onChange)`; assert with `waitFor` | `hooks/useCreateController.test.tsx` |
| DOM/ref-driven | call it from a ref callback in a rendered element; drive with `userEvent` | `hooks/useA11y.test.tsx` |

```tsx
function HookProbe({ value, onChange }: { value: string; onChange: (result: ReturnType<typeof useThing>) => void }) {
	const result = useThing(value);
	useEffect(() => onChange(result), [result]);
	return null;
}

it('returns the debounced value after the delay', async () => {
	const onChange = jest.fn();
	render(<HookProbe value="dress" onChange={onChange} />);
	await waitFor(() => expect(onChange).toHaveBeenLastCalledWith('dress'));
});
```

## 4. Controller (`snap-controller`)

```ts
import 'whatwg-fetch';
import { v4 as uuidv4 } from 'uuid';
import { SearchStore, SearchStoreConfig } from '@athoscommerce/snap-store-mobx';
import { UrlManager, QueryStringTranslator, reactLinker } from '@athoscommerce/snap-url-manager';
import { EventManager } from '@athoscommerce/snap-event-manager';
import { Profiler } from '@athoscommerce/snap-profiler';
import { Logger } from '@athoscommerce/snap-logger';
import { Tracker } from '@athoscommerce/snap-tracker';
import { MockClient } from '@athoscommerce/snap-shared';
import { SearchController } from './SearchController';

const globals = { siteId: 'ga9kq2' };
const searchConfigDefault = { id: 'search', globals: { filters: [] }, settings: {} };
let searchConfig: SearchStoreConfig;
const urlManager = new UrlManager(new QueryStringTranslator(), reactLinker);
const services = { urlManager };

// mocks fetch so beacon client does not make network requests
jest.spyOn(global.window, 'fetch').mockImplementation(() => Promise.resolve({ status: 200, json: () => Promise.resolve({}) } as Response));

describe('Search Controller', () => {
	beforeEach(() => {
		searchConfig = { ...searchConfigDefault, id: uuidv4().split('-').join('') };
	});

	it('has results after search method called', async () => {
		const controller = new SearchController(searchConfig, {
			client: new MockClient(globals, {}),
			store: new SearchStore(searchConfig, services),
			urlManager,
			eventManager: new EventManager(),
			profiler: new Profiler(),
			logger: new Logger(),
			tracker: new Tracker(globals),
		});
		await controller.init();
		const searchPromise = controller.search();
		expect(controller.store.loading).toBe(true);
		await searchPromise;
		expect(controller.store.loaded).toBe(true);
	});
});
```

- **Middleware / events**: `controller.on('beforeSearch', () => false)` cancels the event. Assert
  `jest.spyOn(controller.log, 'warn')` was called with `` `'beforeSearch' middleware cancelled` ``. Async middleware is
  `async (eventData, next: Next) => { ...; await next(); }`. A throwing middleware is asserted through
  `log.error` with `` `error in '<event>' middleware` ``. Event lists are tested with
  `['init', 'beforeSearch', 'afterSearch', 'afterStore'].forEach((event) => it(`tests ${event} …`))`.
- **Switch datasets** with `controller.client.mockData.updateConfig({ search: 'redirect' })` (or keep a
  `client` reference).
- **Redirects**: `delete window.location; window.location = { ...window.location, replace: jest.fn() };`
- **Sibling controllers**: a fix in Search usually needs the same test in Autocomplete / Recommendation
  ([`AGENTS.md` → *Correctness*](../../../AGENTS.md#correctness)).
- **snap-preact level**: `new Snap(config, { client: new MockClient(globals, {}, { delay: 50 }) })`
  (`src/Snap.test.tsx`), or `createSearchController(config, { client })` (`src/create/*.test.ts`).

## 5. Platform plugin (`snap-platforms`)

Use the `createControllerServices()` helper instead of repeating the seven-service literal, and silence
expected errors in `beforeEach` with `jest.spyOn(controller.log, 'error').mockImplementation(() => {})`.
Assert the plugin's effect on the controller (background filters in the request, store fields set),
not that it was called. Reference: `packages/snap-platforms/common/src/plugins/pluginBackgroundFilters.test.ts`.

## 6. Store (`snap-store-mobx`)

```ts
const services = { urlManager: new UrlManager(new UrlTranslator()) };
const searchConfig = { id: 'search' };
const mockData = new MockData();
let searchData: ReturnType<MockData['searchMeta']>;

describe('Search Pagination Store', () => {
	beforeEach(() => {
		expect.hasAssertions();
		searchData = mockData.searchMeta();
	});

	it('returns correct initial state', () => {
		const paginationStore = new SearchPaginationStore({ config: searchConfig, services, data: { search: searchData.search, meta: searchData.meta } });
		expect(paginationStore.page).toBe(searchData.search.pagination?.currentPage);
		expect(paginationStore.totalResults).toBe(searchData.search.pagination?.totalResults);
	});
});
```

Root stores: `new SearchStore(config, services)` then `store.update(searchData)`. Alternative data:
`mockData.searchMeta('filtered')`, `new MockData({ siteId: 'ga9kq2', search: 'hierarchy' })`. Assert
whole objects with `toEqual` when the expected value is known.

## 7. Client (`snap-client`)

```ts
import 'whatwg-fetch';
import { ApiConfiguration } from './Abstract';
import { SearchAPI } from './Search';
import { version } from '@athoscommerce/snap-toolbox';

describe('Search Api', () => {
	beforeAll(() => {
		// mock performance to prevent warning in test
		Object.defineProperty(window, 'performance', { value: { getEntriesByType: jest.fn().mockReturnValue([{ type: 'navigate' }]) } });
	});

	beforeEach(() => {
		window.sessionStorage.clear(); // NetworkCache lives in sessionStorage
	});

	it('can call getSearch', async () => {
		const api = new SearchAPI(new ApiConfiguration({}));
		const requestMock = jest
			.spyOn(global.window, 'fetch')
			.mockImplementation(() => Promise.resolve({ status: 200, json: () => Promise.resolve({}) } as Response));
		const requestUrl = `https://8uyt2m.a.athoscommerce.net/v1/search?siteId=8uyt2m&q=dress&ajaxCatalog=snap%2Fclient%2F${version}&resultsFormat=native`;

		await api.getSearch({ siteId: '8uyt2m', search: { query: { string: 'dress' } } });

		expect(requestMock).toHaveBeenCalledWith(requestUrl, { headers: {}, method: 'GET' });
		requestMock.mockReset();
	});
});
```

Assert the **exact** request URL and init object. Caching: assert `fetch` **call counts** across repeated calls
(`integration.node.test.ts`), and drive `NetworkCache` through a mock storage object.

## 8. URL manager, tracker, event manager, toolbox

- **Translators**: round-trip `deserialize` / `serialize` against exact strings; fix the current URL by
  subclassing and overriding `getCurrentUrl`.
- **UrlManager**: a hand-written `MockTranslator implements Translator` backed by a module-level `url`
  reset in `beforeEach`.
- **Tracker**: `new Tracker({ siteId: 'xxxzzz' }, { mode: 'development', apis: { fetch: global.window.fetch } })`,
  cookies reset per test, `jest.spyOn(tracker.track.shopper, 'login')`.
- **Toolbox (pure functions)**: input → exact output tables. Timers follow `debounce.test.ts`:
  `beforeEach(() => jest.useFakeTimers())`, `afterEach(() => { jest.runOnlyPendingTimers(); jest.useRealTimers(); })`,
  advance in steps and assert the state before each step.
- **New toolbox export**: also add it to the toolbox `index.ts` test if one enumerates exports.
