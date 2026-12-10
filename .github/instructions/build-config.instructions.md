---
applyTo: "package.json,packages/*/package.json,package-lock.json,lerna.json,nx.json,jest.config.json,jest.base.config.json,**/jest.config.js,tsconfig*.json,packages/*/tsconfig*.json,eslint.config.cjs,.github/workflows/**,.husky/**"
---

# Build, dependencies and CI: review checklist

Condensed from root `AGENTS.md` *Commands*, *CI order*, *Dependencies and imports* and *Gotchas* (authoritative).

## Valid findings
- **Manual version bumps** in `package.json` / `lerna.json`. Releases version through Lerna and conventional commits.
- **`package-lock.json` churn unrelated to the PR**, especially entries for `packages/snapps/*`. Co-developing a snapp rewrites the root lockfile, and that must never be committed.
- Type-only or test-only packages added to a package's `dependencies`; they belong in root `devDependencies`.
- A runtime import of a package not declared in the importing package's `package.json`.
- Changing the `preact` / `mobx` root `overrides` without matching `snap-preact` peerDependencies.
- **A new workspace package or sub-export** without both a `jest.base.config.json` `moduleNameMapper` entry and a `tsconfig.test.json` `paths` entry. Otherwise tests resolve stale `dist/`.
- `testTimeout` added to a package `jest.config.js`. It is silently ignored (global-only).
- Renaming the CI job `Tests` in `.github/workflows/test.yml`. Branch protection matches it by name.
- Reordering CI so expensive steps (build, Cypress) run before lint, typecheck and Jest; or CI calling `npm test` (which builds and runs Cypress twice) instead of the split steps.
- Removing `npm run typecheck:tests`. It is the only type gate for test files.
- `npm install` instead of `npm ci` in CI or docs.
- Secrets or tokens in workflow files instead of `${{ secrets.* }}`.
