---
applyTo: "**/cypress/**,**/*.cy.js,**/*.cy.ts,**/*.cy.tsx"
---

# Cypress: review checklist

Condensed from root `AGENTS.md` *Cypress traps* (authoritative) and `docs/skills/testing/e2e.md`.

## Valid findings
- **`it('…', async () => { cy… })` with no real `await`**. Every assertion is silently skipped. Cypress tests must not be `async` unless they genuinely await something (a `before(async () => { await controller.search(); })` that truly awaits is fine).
- **`cy.wrap(value).should(...)` on a value that changes**. It freezes at queue time. Wrap the owner and walk it: `cy.wrap(controller).its('store.…').should(...)`.
- **Fixed waits** (`cy.wait(1100)`); wait on aliases (`@search`, `@beacon/...`) or retryable assertions.
- Selecting on emotion-generated classnames; use `.ss__…` classnames.
- A shortened `cy.snapController()` `settle` default. It passes locally and fails on CI.
- A change to `tests/cypress/support/commands.js` without the whole demo suite run (`testIsolation: false` carries state between specs). Ask in the PR whether it ran.
- A new spec that depends on a previous test's `cy.visit` without saying so.

## House style (do NOT flag)
- Demo specs are plain JS.
- Per-test config through `cy.on('window:before:load', (win) => { win.mergeSnapConfig = {...} })`.
- Template specs with a `config = { url, selectors }` block and a `Setup › has valid config` test that skips when a selector is missing.
- Component specs importing `@athoscommerce/*` from `dist` (requires `npm run build`).
