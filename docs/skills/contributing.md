# Contributing: from a fresh clone to a pull request

The whole workflow for making a change to Snap, checking it locally, checking it on a real site, and
raising the PR. Every step links to the page that owns the detail. Assistant entry points:
`/snap-contribute <what you are changing>` (Claude Code) · `/contribute` prompt (Copilot). Both walk you
through these steps for one change.

This page explains how releases reach sites (section 0) so you know what your change sets off. Running
a release is the maintainers' job and isn't covered here. **Athos employees** start every task with the
pre-flight in [`setup/manual-steps.md`](./setup/manual-steps.md): it links the internal process doc (access,
test accounts, the verified live-check setup) and lists the steps an assistant can't do for you.

## 0. The ecosystem: what lives where

Snap is the SDK. Customer sites don't use this repo directly: each site is its own project (a
**snapp**) that installs Snap from npm, is built by CI and is served from the Athos CDN. A few
repos and tools connect the two.

### The repos and tools

| Repo / tool | What it is | Its role for a Snap contributor | You touch it when |
|---|---|---|---|
| **`AthosCommerce/snap`** (this repo) | The SDK monorepo: 11 packages published to npm as `@athoscommerce/snap-*` (`snap-preact` is the one sites install), plus the private `snap-preact-demo` (demo stores) and `snap-shared` (test fixtures), and the docs site source in `docs/` | Where almost every change is made | always |
| **`snapfu`** (npm CLI, source `AthosCommerce/snapfu`) | The command line tool for snapps. `snapfu init` creates a snapp from a scaffold. `snapfu patch list / apply` upgrades a snapp to a new Snap version. `snapfu recs` and `snapfu badges` `init / list / sync / archive` manage custom recommendation and badge templates. `snapfu secrets` stores project secrets, and `snapfu login` signs in with GitHub so `init` can create the repo | Lets you create a throwaway snapp, or apply your release's patch to one. Not needed for ordinary snap changes | creating a snapp, testing a patch, working on recs/badge templates. Install it with `npm install -g snapfu` |
| **`AthosCommerce/snapfu-extension`** | A Chrome extension that injects a bundle into any site: your local `https://localhost:3333/bundle.js`, or a CDN branch build. It blocks the site's existing script, and its *Integration Details* panel shows the Snap version and controllers that loaded | How you see your change on a **live** customer site without deploying anything (step 5) | always (load it once in step 1) |
| **`AthosCommerce/snapfu-library`** | The patch catalogue: `athos/preact/patches/<version>/patch.preact.<version>.yml` for each release. `snapfu patch` clones it to `~/.athoscommerce/snapfu-library` | Every release of this repo adds a patch here **automatically** (see the flow below). A breaking change needs its patch reviewed or hand-edited | your change needs a migration step in snapps |
| **`snapfu-scaffold-*` repos** (e.g. `AthosCommerce/snapfu-scaffold-preact-templates`) | Starter projects that `snapfu init` copies. It finds them by searching GitHub for repos named `snapfu-scaffold-*` | They decide what a *new* snapp starts with, such as ESLint config validation (see [`REFERENCE_CONFIG_VALIDATION.md`](../REFERENCE_CONFIG_VALIDATION.md)) | a change alters what a fresh project should contain |
| **`snap-implementations` org** | One repo per customer site (the snapps), e.g. [`snap-implementations/demo.shopify`](https://github.com/snap-implementations/demo.shopify). The default branch is `production` | Real sites to test against (step 5). Never commit to one from snap work | testing on a real site |
| **`snap-action`** (GitHub Action; the docs link to `searchspring/snap-action`) | The CI step in every snapp: it builds the bundle and deploys it to `https://snapui.athoscommerce.io/<siteId>/bundle.js` (`production` branch) or `…/<siteId>/<branch>/bundle.js` | Why a snapp's branch can be previewed with `?athos-preview=<branch>` (see [`BUILD_DEPLOY.md`](../BUILD_DEPLOY.md)) | rarely; it's owned outside this repo |
| **`AthosCommerce/magento2-module`** | The Magento 2 extension that adds Athos tracking and stores the shopper id | `@athoscommerce/snap-platforms/magento2` reads what it writes | changing the Magento platform helpers |
| **`searchspring/*`** (`searchspring/snap`, `@searchspring/snap-preact`, `searchspring/community`) | The original Searchspring line Snap was forked from. The community repo still holds the contribution, conduct and security policies the root `CONTRIBUTING.md` links to | A snapp on `@searchspring/snap-preact` **can't** be linked to this repo. Some build tooling is still published under `@searchspring/*` (e.g. `browserslist-config-snap`) | checking a snapp's line (step 5.1) |
| **Docs site** `athoscommerce.github.io/snap` | Built from `docs/`, the package READMEs and `docs-sitemap.json` | Where your doc changes are published (on release) | every change with docs (see [`docs-updates/README.md`](./docs-updates/README.md)) |

### How a change gets from your branch to a live site

```
feat/<x> ──PR──▶ develop ──release PR──▶ main
   │                                       │  Publish workflow (publish.yml)
   │ Tests workflow (test.yml) on each PR: │   • lerna: bump version from conventional commits,
   │  lint · typecheck · Jest · sitemap ·  │     publish @athoscommerce/snap-* to npm, GitHub release
   │  build · Cypress · preview demo build │  then, when Publish succeeds:
   │  synced to the CDN under the branch   │   • Merge (merge.yml): main merged back into develop
   │  name                                 │   • Patch Generate (patchGenerate.yml): opens a PR in
   │                                       │     snapfu-library with patch.preact.<version>.yml
   │                                       │   • Docs (docs.yml): docs site + demo stores redeployed
   ▼                                       ▼
snapp repo (snap-implementations/<site>):  snapfu patch apply <version>  → PR on the snapp
  ──merge to production──▶ snap-action builds ──▶ snapui.athoscommerce.io/<siteId>/bundle.js
```

What this means for your change:

- **Nothing reaches a site until a snapp upgrades.** Each snapp pins an exact Snap version and moves only
  when someone applies a patch, which is why breaking changes and removals are so costly (Constitution §2).
- **Your commit messages become the release notes and pick the version bump.** That's why commits go
  through `npm run commit`, and why `feat:`, `fix:` and `BREAKING CHANGE:` matter.
- **A change that needs work in each snapp** (a renamed option, a moved import, a changed default) needs
  its generated patch in snapfu-library checked. Say so in your PR description.
- The `beta` branch publishes canary pre-releases under the `beta` npm tag (`npm run release:beta`).

Read the root [`AGENTS.md`](../../AGENTS.md) before your first change; it holds the rules PRs are
reviewed against. Read the nested `AGENTS.md` files when you touch their area (see
[`README.md`](./README.md#where-the-rules-live)).

## 1. Set up once

Node 24, npm 10+, git with an SSH key on GitHub, and Chrome.

```sh
git clone git@github.com:AthosCommerce/snap.git
cd snap
npm ci
npm run build        # Storybook, the demo store and snapps load Snap from dist/
npm run doctor       # read-only environment check
```

**Snapfu extension**: clone `AthosCommerce/snapfu-extension`, open `chrome://extensions`, turn on
**Developer mode**, click **Load unpacked** and pick its `release` folder.

Details and troubleshooting: [`setup/README.md`](./setup/README.md).

## 2. Decide the route and plan

1. **Route**: [`core/spec-driven.md`](./core/spec-driven.md). Direct, a tinyspec, bug triage, or a full spec.
   A bug reported on a customer site starts with [`bugs.md`](./bugs.md) (`/snap-bug`).
2. **Sibling to copy**: [`core/copy-from.yml`](./core/copy-from.yml).
3. **Files to touch**: [`core/touchpoints.yml`](./core/touchpoints.yml). Tests, readme, stories, docs and
   the sitemap are on that list.
4. Write the file list down (Constitution §8). An assistant waits for your go-ahead here.

## 3. Make the change

```sh
git checkout develop && git pull
git checkout -b feat/<short-name>      # or fix/<short-name>
```

| Changing | Guide | Claude Code |
|---|---|---|
| a component, prop, lang key, theme or hook | [`components/README.md`](./components/README.md) | `snap-component` |
| controllers, stores, client, URL manager, events, tracking, plugins, `Snap` | [`architecture/README.md`](./architecture/README.md) | `snap-core` |
| tests | [`testing/README.md`](./testing/README.md) | `/snap-unit-tests` |
| docs | [`docs-updates/README.md`](./docs-updates/README.md) | `/snap-docs-update` |

## 4. Check it locally

Run each command from the monorepo root unless the row says otherwise.

| What | Start it with | Open |
|---|---|---|
| Component Storybook | `npm run storybook:preact` | http://localhost:6006 |
| Prop matrices (theme work only) | `npm run storybook:matrix` | http://localhost:6007 |
| Demo store: Snap | `npm run dev` | https://localhost:2222/snap/ |
| Demo store: Snap Templates | `npm run dev` | https://localhost:2222/templates/ |
| Demo store: Hybrid | `npm run dev` | https://localhost:2222/hybrid/ |
| Docs (the repo's markdown) | `npm run dev:docs` | http://localhost:1111 |
| A snapp (step 5) | `npm run dev` in `packages/snapps/<snapp>` | https://localhost:3333 |

Each demo store has more pages than its index; open them by name (files in
`packages/snap-preact-demo/public/<store>/`):

| Demo store | Pages |
|---|---|
| Snap | `index`, `category`, `product`, `recommendations`, `bundle`, `email`, `finder`, `cart`, `order` |
| Snap Templates | `index`, `category`, `product`, `recommendations`, `bundle`, `email` |
| Hybrid | `index`, `category`, `product`, `recommendations`, `bundle`, `email`, `finder` |

The `https` addresses use a self-signed certificate: the first time, click **Advanced**, then **Proceed**.
https://localhost:2222 on its own redirects to `/snap/`. Set `SNAP_DEV_PORT` to move the demo off 2222.

**Storybook (components)**

1. Terminal 1: `npm run dev`. It rebuilds `dist/` as you edit.
2. Terminal 2: `npm run storybook:preact`, then open http://localhost:6006.
3. Open the component's story and change its props in the **Controls** panel.

**Demo store**

1. With `npm run dev` running, open https://localhost:2222/templates/index.html?q=yoga (or `/snap/`, `/hybrid/`).
2. To try a new prop or option, add it to that store's config **temporarily**, e.g.
   `packages/snap-preact-demo/templates/src/index.tsx` under `theme.overrides.default`. Don't commit it.
3. Right-click the element and choose **Inspect** to check the markup. A changed tag or attribute can look
   identical, because themes style by class.

**Gates**: `npm run lint && npm run typecheck:tests && npm run test:core`, plus the conditional checks in
[`core/verify.yml`](./core/verify.yml).

**Test plan**: `/snap-manual-test` (Claude Code) or `/manual-test` (Copilot) writes numbered steps with
links into the pages above, then runs them one by one in a visible Chrome window, or gives you the plan
to follow by hand. Details: [`testing/manual.md`](./testing/manual.md).

## 5. Check it on a real site (when the change affects what a site renders)

A snapp cloned into `packages/snapps/` builds against your local Snap, so the live site runs your change
in your browser only. **Clean up first** (step 6) if another snapp is already there. Full background:
[`setup/snapps.md`](./setup/snapps.md). An assistant runs steps 1–10 as one
[end-to-end run](./core/run-plan.md): one go-ahead, then every step, stopping only when something needs you.

1. **Check the site is on the Athos line.** Its `package.json` must list `@athoscommerce/snap-preact`. A
   `@searchspring/snap-preact` snapp can't use this repo.
2. **Clone it into `packages/snapps/`**, and only there. Anything directly in `packages/` is treated as
   part of Snap and started by `npm run dev`.
   ```sh
   git clone git@github.com:snap-implementations/<snapp>.git packages/snapps/<snapp>
   ```
3. **Match the Snap version.** In `packages/snapps/<snapp>/package.json`, set `@athoscommerce/snap-preact`
   to the version in `lerna.json`.
4. **Link it to your local Snap**, from the monorepo root:
   ```sh
   npm run clean && npm install && npm run build
   npm run doctor -- --snapp <snapp>     # "Uses local packages" must pass
   ```
   (Equivalent manual check: `ls packages/snapps/<snapp>/node_modules/@athoscommerce/snap-preact` must print
   *No such file or directory*. If it lists a folder, the version in step 3 is wrong; fix it and repeat.)
5. **Turn on your change** (only for a new prop or option). **Add** it to the site's existing overrides;
   never replace them. Replacing an existing overrides object (e.g. `default: defaultOverrides` in
   `src/index.tsx`) with a new one wipes the site's layout and breaks search.
6. **Start two terminals.** Terminal 1, monorepo root: `npm run dev`. Terminal 2:
   `cd packages/snapps/<snapp> && npm run dev`, which serves https://localhost:3333/bundle.js.
7. **Accept the certificate**: open https://localhost:3333/bundle.js once, **Advanced** → **Proceed**.
8. **Check the local page**: the files in the snapp's `public/` (e.g. `https://localhost:3333/mockup.html?q=…`;
   names differ per snapp, and some only have `index.html`). Live-site paths like `/search` give a 404 here.
9. **Check the live site**: open the store's search page, click the Snapfu extension, click **local**,
   switch the toggle on, and reload. *Integration Details* should show the `lerna.json` version. Claude can
   do this step in its own browser after a one-time setup
   ([`testing/manual.md` §4](./testing/manual.md#4-live-storefront-checks)).
10. **Finish**: switch the Snapfu toggle off and do step 6. **Nothing in the snapp is committed.**

## 6. Clean up (before cloning a snapp, and when you are done with one)

1. Stop everything: **Ctrl+C** in each terminal running `npm run dev` or Storybook.
2. Remove the old snapp and what it left behind, from the monorepo root:
   ```sh
   rm -rf packages/snapps/<old-snapp>
   rm -f node_modules/<old-snapp>
   git checkout package-lock.json
   npx nx reset
   ```
3. Check: `git status` lists only your own changes, `packages/snapps/` holds only `README.md`, and
   `npm run doctor` passes.

| Command | What it prevents |
|---|---|
| `rm -rf packages/snapps/<old-snapp>` | two snapps fighting for port 3333 (`EADDRINUSE`) |
| `rm -f node_modules/<old-snapp>` | a broken workspace symlink to the deleted folder |
| `git checkout package-lock.json` | the snapp's dependencies leaking into your PR, and `lerna ERR! ENOENT` on the deleted folder |
| `npx nx reset` | the Nx cache still pointing at the deleted folder |

## 7. Self-review and raise the PR

1. [`self-review.md`](./self-review.md) (`/snap-self-review`). Fix what it finds.
2. Commit with `npm run commit` (conventional commits; release notes come from them).
3. Push and open the PR **into `develop`**. The description lists interface changes (added, changed or
   removed; breaking or not), a `## How to test` section (the test plan from step 4, with links) and anything
   not self-evident.
4. CI (`Tests` job) runs lint → typecheck → Jest → sitemap check → build → Cypress → preview deploy.
   Copilot reviews against `.github/copilot-instructions.md` and `.github/instructions/`.

Assistants prepare steps 1–3 as text and commands. **You** run the commit, push and PR (Constitution §8)
unless you explicitly ask the assistant to do it.
