# Setup: the monorepo dev environment

How to get from a fresh clone to a working Snap environment, and how to check it. This covers the
monorepo itself. Working on a customer implementation against local Snap packages is
[`snapps.md`](./snapps.md).

Commands and gotchas are owned by [`/AGENTS.md`](../../../AGENTS.md) (*Commands*, *Gotchas*); this
page sequences them. Assistant entry point: `/snap-setup` (Claude Code) or the `/setup` prompt
(Copilot).

## 0. Check first

**Pre-flight**: [`manual-steps.md`](./manual-steps.md). Athos employees read the internal process doc
before every task and test; that page links it and lists the steps an assistant can't do for you
(access, SSH and `gh auth`, loading Snapfu into your Chrome, `snapfu login`, approving the browser
server, restarting Claude Code).

```bash
npm run doctor            # read-only; prints the fix for every failing check
npm run doctor -- --json  # same, machine-readable (what /snap-setup reads)
npm run doctor -- --live  # also the browser for live-storefront checks (testing/manual.md §4)
```

[`scripts/snap-doctor.mjs`](../../../scripts/snap-doctor.mjs) checks Node/npm versions, the local
TypeScript install, the Husky hook, whether `packages/*/dist` exists and is newer than `src/`, dev
ports, and every snapp under `packages/snapps/`. It never installs, builds or edits anything.

## 1. Prerequisites

| Need | Why | Source |
|---|---|---|
| **Node 24** | CI runs 24 in every workflow. There is no `.nvmrc` or `engines` field, so match it yourself | `.github/workflows/test.yml` |
| npm 10+ | workspaces + `--workspace` scripts | `docs/SNAP_SETUP.md` |
| git with SSH to `github.com/AthosCommerce` | clone + push | |
| `gh`, signed in (`gh auth login`) | finding snapps in `snap-implementations` (`/snap-bug`), reading PRs | |
| Chrome with the Snapfu extension loaded | checking a change on a live site yourself | [`contributing.md` §1](../contributing.md#1-set-up-once) |
| `snapfu` CLI (`npm install -g snapfu`, then `snapfu login`) | only to create a snapp or test a patch | [`contributing.md` §0](../contributing.md#0-the-ecosystem-what-lives-where) |

## 2. Install, build, run

```bash
git clone git@github.com:AthosCommerce/snap.git && cd snap
npm ci                 # never `npm install`: the lockfile is the source of truth
npm run build          # ESM-only library build: enough for Cypress, the demo and snapps
npm run dev            # tsc --watch in every package + demo at https://localhost:2222
```

| Server | Command | URL |
|---|---|---|
| Demo store (search, templates, hybrid) | `npm run dev` (or `npm run dev --workspace=@athoscommerce/snap-preact-demo`) | https://localhost:2222 (`SNAP_DEV_PORT` overrides) |
| Demo with universal bundles | `npm run dev:universal` | same |
| Storybook | `npm run storybook:preact` | http://localhost:6006 |
| Storybook prop matrices (theme dev only) | `npm run storybook:matrix` | http://localhost:6007 |
| Docs site | `npm run dev:docs` | http://localhost:1111 |

The demo serves three stores: https://localhost:2222/snap/, `/templates/` and `/hybrid/` (the bare port
redirects to `/snap/`). Each has pages beyond `index.html`; the per-store page list is in
[`contributing.md` §4](../contributing.md#4-check-it-locally).

`.claude/launch.json` already defines the two Storybook servers for Claude Code's preview.

**HTTPS:** the demo and snapp dev servers use webpack-dev-server's self-signed certificate. Open the
bundle URL once (`https://localhost:2222` or `https://localhost:3333/bundle.js`) and accept the
warning, or bundles injected into another page fail to load without any error.

## 3. What you need for what

| Task | Needs `npm ci` | Needs a build |
|---|---|---|
| `npm run lint`, `npm run typecheck:tests`, `npm run test:core` | yes | **no**: Jest maps `@athoscommerce/*` to `src/` |
| Storybook | yes | no |
| `npm run test:e2e` (both Cypress suites) | yes | **yes**, `npm run build` |
| Demo dev server | yes | yes, or the `npm run dev` watchers |
| A snapp in `packages/snapps/` | yes, but see [`snapps.md`](./snapps.md) | yes |
| Publishing, CI preview deploy | yes | `npm run build:prod` |

## 4. Committing

- `npm run commit` runs Commitizen with conventional commits and a 150-character header. Release
  versions come from these messages, so **no manual version bumps** (`standard-version` / Lerna own them).
- The pre-commit hook runs `lint-staged` (Prettier + ESLint on staged JS/TS). It does **not** run
  Jest or the test typecheck, so run [`core/verify.yml`](../core/verify.yml) `before_pr` yourself.
- Branch from `develop` for normal work. `main` is release-only (the publish workflow runs on `main`).

## 5. When it breaks

| Symptom | Cause | Fix |
|---|---|---|
| `npx tsc` reports nonsense config errors | no local install, so a global compiler ran | `npm ci` |
| Cypress fails importing `@athoscommerce/*` | no `dist/` | `npm run build` |
| Demo starts but shows old behaviour | watcher not running / stale Nx cache | `npm run dev`, or `npm run clean:cache && npm run build` |
| Tests resolve a package from `dist/` | a new package or sub-export missing from `jest.base.config.json` `moduleNameMapper` / `tsconfig.test.json` `paths` | add both (AGENTS.md *Gotchas*) |
| `testTimeout` in a package config does nothing | it is global-only | `jest.setTimeout()` in the file |
| Port already in use | another dev server | `npm run doctor` lists busy ports |
| Fresh git worktree fails everything | worktrees have no `node_modules` or `dist` | `npm ci && npm run build` in the worktree |
