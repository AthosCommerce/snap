# Setup: co-developing a Snap implementation ("snapp")

A **snapp** is a customer site build: a Snap implementation repo from the `snap-implementations`
GitHub org, scaffolded by `snapfu`. Cloning one into `packages/snapps/<site>/` lets you develop and
debug Snap packages against a real implementation, with the implementation's
`@athoscommerce/*` imports resolved to **your local packages**.

Background: [`packages/snapps/README.md`](../../../packages/snapps/README.md). Assistant entry point:
`/snap-setup <site>` (Claude Code) or `/setup` (Copilot). Configuring the implementation itself
(theme, `styles.ts`, result components, plugins, targets) is outside this repo's conventions. Use
the integrator docs ([`docs/TEMPLATES_*.md`](../../)) and, in Claude Code, the
`athos-snap-implementation-plugin` skill if you have it installed.

## How the linking works (why the steps matter)

- Root `package.json` `workspaces` includes `packages/snapps/*`, but `lerna.json` does **not**. Root
  `npm run build` and `npm run dev` never build or serve a snapp.
- npm links a snapp's `@athoscommerce/snap-preact` to `packages/snap-preact` **only when the snapp's
  version equals the local version in `lerna.json`**. Any other version silently installs a registry
  copy into `packages/snapps/<site>/node_modules/@athoscommerce`, and your local changes never
  reach the bundle.
- snap-preact's `exports` point at `dist/esm/...`, so local packages must be **built** (or watched).
- `preact`, `mobx` and `mobx-react-lite` must match the root `overrides` / snap-preact
  `peerDependencies`. A second copy of any of them breaks hooks and MobX observers.
- Installing a snapp needs `npm install` (not `npm ci`) and **rewrites the root
  `package-lock.json`**. That change must never be committed to Snap.
- `packages/snapps/*/` is gitignored by Snap and excluded from Snap's ESLint. Each snapp keeps its
  own `.git`, its own branches and its own `production` branch.

## Steps

An assistant runs all of this, clean-up and checks included, as one
[end-to-end run](../core/run-plan.md) after a single go-ahead.

Before you start: only `@athoscommerce/snap-preact` snapps can be linked (check the snapp's
`package.json`; a `@searchspring/snap-preact` one can't). Clone **only** into `packages/snapps/`:
anything directly under `packages/` is a Lerna package, and `npm run dev` would start it. If another
snapp is already there, do [Cleaning up](#cleaning-up) first.

```bash
# 0. Snap environment is healthy
npm run doctor

# 1. Clone the implementation (its own repo, its own git)
git clone git@github.com:snap-implementations/<site>.git packages/snapps/<site>

# 2. Align versions in packages/snapps/<site>/package.json
#    @athoscommerce/snap-*      -> exactly the lerna.json version (e.g. "1.17.1")
#    preact / mobx / mobx-react-lite -> root overrides / snap-preact peerDependencies

# 3. Reinstall at the root so npm links the workspace
npm run clean && npm install

# 4. Build Snap (or keep watchers running)
npm run build

# 5. Verify the link before debugging anything
npm run doctor -- --snapp <site>
#    manual equivalent: this must print "No such file or directory"
ls packages/snapps/<site>/node_modules/@athoscommerce/snap-preact

# 6. Run
npm run dev --workspace=@athoscommerce/snap-preact   # terminal A: watch the package you are changing
cd packages/snapps/<site> && npm run dev             # terminal B: https://localhost:3333
```

`npm run dev` at the root also works for terminal A, but it starts every watcher plus the demo on
port 2222.

To try a new prop or option on the site, **add** it to the snapp's existing overrides (for example
`src/overrides/default.ts`). Never replace the overrides object the snapp already passes (e.g.
`default: defaultOverrides` in `src/index.tsx`): that drops the site's layout and breaks search.

To reproduce a reported bug on the **site's released Snap version** first, leave the snapp's version as it
is for that phase; see [`bugs.md` §5](../bugs.md#5-reproduce-on-the-snapp-released-snap-first-then-local-snap).

## Seeing it on the real site

- **Mockups**: `public/*.html` in the snapp load `bundle.js` with `id="athos-context"`. Open
  `https://localhost:3333/<mockup>.html?q=<term>`. Names differ per snapp, and some only have `index.html`.
  Live-site paths like `/search` return 404 on 3333.
- **Live storefront**: the *Snapfu Chrome extension* in `local` mode injects
  `https://localhost:3333/bundle.js` into the site and blocks the production bundle
  (`snapui.athoscommerce.io/*/bundle.js`). Accept the self-signed certificate first by opening the
  bundle URL once. Open the store, click the extension, choose **local**, switch the toggle on and reload.
  *Integration Details* should show the `lerna.json` version. Switch the toggle off when you finish.
  Claude can run this check itself in a Playwright Chromium with Snapfu loaded, after a one-time setup
  ([`testing/manual.md` §4](../testing/manual.md#4-live-storefront-checks)); it does so only when asked.
- **Deployed branch previews** (`?athos-preview=<branch>`) are built by the snapp's own CI and do
  **not** include your local Snap changes. Snap changes reach implementations only after a Snap
  release, through the patch that `.github/workflows/patchGenerate.yml` publishes to the snapfu library.

## Universal (legacy-browser) bundles

Webpack resolves workspace symlinks to their real paths (`packages/snap-*/dist`), so the scaffold's
babel `include: [/node_modules\/@athoscommerce/, ...]` no longer matches and local packages go
untranspiled. Only when testing `universal.bundle.js` locally, add `path.resolve(__dirname, '../../')`
to that `include` in the snapp's `webpack.universal.js` and **don't commit it to the implementation**.
The demo solves this properly with `universalTranspilationRule` from `packages/snap-preact/webpack/`.

## Standard vs Snap Templates implementations

| | Snap Templates (`athos.distribution: "templates"`) | Standard Snap |
|---|---|---|
| Scaffold | `snapfu-scaffold-preact-templates` | `snapfu-scaffold-preact` |
| Entry | `src/index.tsx` → `new SnapTemplates(validateTemplatesConfig…({...}))` | `src/index.js` → `new Snap({ controllers, instantiators })` |
| UI | library templates + theme overrides + a few custom result components | the project's own JSX components and SCSS |
| Snap code it exercises | `packages/snap-preact/src/Templates/**`, themes, library components | controllers, stores, `Snap.tsx`, components used directly |
| Lint | ESLint 9 + `@athoscommerce/snap-preact/eslintplugin` (`snap-config/*` rules) | ESLint 8 |

## Cleaning up

Do this before cloning a different snapp and when you are done with one. Nothing in a snapp is ever
committed from Snap work.

```bash
# stop every `npm run dev` / Storybook terminal first (Ctrl+C)
rm -rf packages/snapps/<site>      # the snapp folder (gitignored by Snap)
rm -f node_modules/<site>          # the workspace symlink npm left at the root
git checkout package-lock.json     # drop the snapp's lockfile entries
npx nx reset                       # Nx cache still points at the deleted folder
```

Then check that `git status` shows only your own changes, `packages/snapps/` holds only `README.md`, and
`npm run doctor` passes. If `node_modules` is now out of sync with the lockfile, run `npm ci`.

| Skipped step | Symptom |
|---|---|
| removing the old snapp | `EADDRINUSE` on 3333: two snapps fighting for the port |
| `rm -f node_modules/<site>` | a broken symlink to the deleted folder |
| `git checkout package-lock.json` | snapp dependencies in your PR, and `lerna ERR! ENOENT` on the deleted folder |
| `npx nx reset` | Nx tasks that fail on, or still list, the deleted project |

## Checklist (what `npm run doctor -- --snapp <site>` verifies)

- `@athoscommerce/snap-*` == `lerna.json` version
- preact / mobx / mobx-react-lite aligned with root
- no nested `node_modules/@athoscommerce` in the snapp; root `node_modules/@athoscommerce/snap-preact` is a symlink
- no nested preact / mobx in the snapp
- `athos.siteId` present; templates vs standard detected
- universal include patched (warning only)
- unique dev port per snapp
- snapp has its own `.git` and is gitignored by Snap
- a mockup loads `bundle.js`
- root `package-lock.json` untouched (warning when dirty)
