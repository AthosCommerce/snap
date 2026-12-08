---
applyTo: "**/*.test.ts,**/*.test.tsx"
---

# Unit tests: review checklist

Condensed from root `AGENTS.md` *Tests* / *Testing* (authoritative) and `docs/skills/testing/`.
Findings on added or changed lines only.

## Valid findings
- A bug fix whose test would pass without the fix, or no test at all.
- A new prop, option or feature tested only for "renders" or "is defined", not its behaviour (event wiring, rendered label/href/class, request sent, store value).
- Loose assertions where the exact value is known (`toContain`, `length > 0`, `toBeGreaterThan(0)`); prefer `toEqual` on the full payload and assert the "before" state.
- **Assertions that never run**: a matcher without parentheses (`.toBeDefined;`, `.not.toHaveBeenCalled;`).
- A test name or comment that doesn't describe the body.
- `it.only`, `describe.only`, `it.skip`, `rendered.debug()`, `console.log` left in.
- Real-time waits (`setTimeout` promises); use fake timers or `waitFor`. Fake timers not restored (`jest.useRealTimers()` in `finally` / `afterEach`).
- A spy on `window`, `console` or `Storage` without `mockRestore` / `jest.restoreAllMocks()`.
- Selecting on emotion-generated classnames (`.css-xxxx`).
- Inline response JSON when a `@athoscommerce/snap-shared` `MockData` fixture fits (`searchMeta()`, `autocompleteMeta()`, `recommend()`, `updateConfig({ search: '<file>' })`).
- Client or beacon tests without `import 'whatwg-fetch'` + `jest.spyOn(global.window, 'fetch')`.
- Controller tests reusing a fixed controller id where storage matters (use `uuidv4().split('-').join('')`).
- New relative imports into another package's `src`, or production code changed only so a test can pass.

## House style (do NOT flag)
- `import { h } from 'preact'` at the top of component tests.
- Querying with `rendered.container.querySelector('.ss__…')` instead of `screen` / `getByRole`.
- Component test blocks: `renders`, `can disableStyles` (`classList.length` 1), the theme trio, the `lang` loop, `styled` / `native` describes.
- `userEvent` default import (`await userEvent.click(el)`), and `userEvent.setup({ advanceTimers })` with fake timers.
- In-file `jest.setTimeout(10000)`. It is deliberate: `testTimeout` is global-only.
- `// @ts-ignore` and `as any` in tests.
- Repeating the seven-service controller constructor per test.
- No jest-dom matchers outside snap-preact (only snap-preact loads them).
- Hooks tested through a probe component instead of `renderHook` (no file uses `renderHook`).

Jest is transpile-only. Type errors in tests are caught only by `npm run typecheck:tests`; flag obviously wrong types.
