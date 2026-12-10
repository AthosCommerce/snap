# Quickstart: validating SE-400

How to prove the change works. Contract: [contracts/autocomplete-submit.md](./contracts/autocomplete-submit.md).

## Automated

```sh
npx jest packages/snap-preact/src/Templates/Stores/TabManagerStore.test.ts \
         packages/snap-controller/src/Autocomplete/AutocompleteController.test.ts \
         packages/snap-preact/src/Templates/SnapTemplates.test.tsx
npm run lint && npm run typecheck:tests && npm run test:core
npm run build:sitemap -- --check   # a package README changes
```

Expected: the three `submitting autocomplete tabs` tests in `TabManagerStore.test.ts` (committed failing
in `1187d4104`) now pass, as do the new controller, tab manager and config tests.

## Demo store

Setup: `npm run build`, then `npm run dev --workspace=@athoscommerce/snap-preact-demo`.
Add the tabs in the browser only (no source edit) before the page script runs. Use two catalogs where the Blog catalog
spell-corrects "black beanies" and the Products catalog does not; the siteIds used for SE-400 are in the ticket
(customer siteIds are not committed to this repo):

```js
window.mergeSnapConfig = {
	autocomplete: {
		tabs: [
			{ id: 'acProducts', siteId: '<products-siteId>', param: 'prod', label: 'Products', default: true },
			{ id: 'acBlog', siteId: '<blog-siteId>', param: 'blog', label: 'Blog' },
		],
	},
	theme: { overrides: { default: { tabSelection: { enableEmptyTabs: true } } } },
};
```

| # | Open | Do | Expect |
|---|---|---|---|
| 1 | [Templates search](https://localhost:2222/templates/index.html) | type `black beanies`, Products active, press Enter | URL is `?q=black+beanies&tab=prod`, no `fallbackQuery` (before the fix: `&fallbackQuery=block+beanies`) |
| 2 | same page | type `black beanies`, click the Blog tab, press Enter | URL has `fallbackQuery=block+beanies` and `tab=blog` |
| 3 | same page | Blog, then back to Products, press Enter | no `fallbackQuery`, `tab=prod` |
| 4 | same page, without `mergeSnapConfig` | type a misspelt query with a correction, press Enter | `fallbackQuery` present as before (untabbed unchanged) |
| 5 | any step | console | no new errors |
