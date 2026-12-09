# Quickstart: validate SE-400 (only the active autocomplete tab submits)

**Feature**: [spec.md](./spec.md) · **Contract**: [contracts/autocomplete-settings.md](./contracts/autocomplete-settings.md)

## 1. Automated (decides "done")

From the repo root:

```sh
npx jest packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts
npx jest packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts
npx jest packages/snap-preact/src/Templates/SnapTemplates.test.tsx

npm run lint && npm run typecheck:tests && npm run test:core
npm run build:sitemap -- --check      # a controller README changed
```

**Regression check (FR-008)**: run the new two-controller test in `TabManagerStore.test.ts` against the
code *before* the fix. Stash only the source changes, or use `git diff` to check the test fails. It must
fail there and pass with the fix.

If `test:core` flakes under load (seen on this machine with fixed-wait Autocomplete and Snap suites),
re-run with `npx jest --maxWorkers=6`.

## 2. In the browser (demo store, Snap Templates)

Prerequisites: `npm ci`, `npm run build` (or the `npm run dev` watchers), and the demo at
`https://localhost:2222` (`npm run dev --workspace=@athoscommerce/snap-preact-demo`).

The demo has no tabs by default. Opt in with the demo's `window.mergeSnapConfig` hook, which must be set
before the bundle loads. Use a Playwright init script (`/snap-manual-test` does this), or temporarily add
an inline `<script>` before the bundle in `packages/snap-preact-demo/public/templates/index.html` and
**revert it** afterwards:

```js
window.mergeSnapConfig = {
	autocomplete: {
		tabs: [
			// the two catalogs from the ticket: "black beanies" is corrected only by the second one
			{ id: 'acProducts', siteId: 'at3rsm', param: 'prod', label: 'Products', default: true },
			{ id: 'acBlog', siteId: 'atp3nr', param: 'blog', label: 'Blog' },
		],
	},
};
```

| # | Do | Expect (fixed) | Before the fix |
|---|---|---|---|
| 1 | Open `https://localhost:2222/templates/`, type `black beanies`, press Enter | URL has `q=black+beanies` and `tab=prod`, **no** `fallbackQuery` | `fallbackQuery=block+beanies` |
| 2 | Type `black beanies`, click the **Blog** tab in the dropdown, press Enter | `fallbackQuery=block+beanies` and `tab=blog` | Same, or the Products tab's values, depending on handler order |
| 3 | Back to step 1's page (browser Back), Products active, press Enter | No `fallbackQuery` (the leftover input was removed) | A leftover `fallbackQuery` can be resubmitted |
| 4 | Remove `tabs` (plain demo), search a misspelling that gets corrected | `fallbackQuery` is set, as today | Same |

To check the Enter-with-action path, also set `autocomplete: { action: '/templates/' }` in the merge
object and repeat steps 1–2.

The siteIds come from the ticket's reproduction. If those catalogs no longer return the correction, use
any two catalogs that disagree about the correction for one query.

## 3. On the reporting site (optional, after release)

brixton.com hides the bug with `globals.search.query.spellCorrection: false` on its Blog and Pages tabs.
Once a release containing this fix is on the site, removing that override is the follow-up (out of scope
here). Validate it with a snapp branch preview (`?athos-preview=<branch>`, see `docs/skills/setup/snapps.md`).
