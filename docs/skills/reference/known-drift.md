# Known drift: where existing docs and code disagree

Found while building `docs/skills/` (2026-12-08, v1.17.1), rechecked on 2026-12-09 after the docs-site
review (#409) fixed several entries. **These are not review findings** on a PR
that did not touch them (Constitution §9). They are a backlog. Fix each in its own PR, and update
this list when one is fixed.

## `AGENTS.md` files vs code

| Where | Says | Code does |
|---|---|---|
| `/AGENTS.md` Commands + Testing | `npm run test` = Jest, build, Cypress | `typecheck:tests && test:core && build && test:e2e` (typecheck first) |
| `/AGENTS.md` Conventions | "JSX pragma is `h`", React aliased to Preact | snap-preact uses `jsx: react-jsx` + `jsxImportSource: @emotion/react`; Storybook does not alias react |
| `/AGENTS.md` Testing | jsdom except `snap-event-manager` | also `node`: `snap-preact/eslint` tests and `snap-client/.../integration.node.test.ts` |
| `/AGENTS.md` Architecture | snap-store-mobx holds "Cart, Storage" | `StorageStore` lives in snap-toolbox (re-exported by store-mobx) |
| `/AGENTS.md` Architecture | client endpoints Search, Meta, Recommend, Suggest | also Products (`/v1/products`) |
| `/AGENTS.md` Gotchas | snap-preact sub-exports `/components`, `/toolbox` | also `./webpack`, `./eslintplugin` |
| `/AGENTS.md` Gotchas | new packages need both `moduleNameMapper` and `paths` | `snap-shared` is only in `paths` (resolves via symlink + no `main`) |
| `components/AGENTS.md` | generateFeed publishes every `.md` under `src/` | only those next to a story / mdx |
| `components/AGENTS.md` Registration | `themeComponents.ts` + `LibraryStore.ts` | full list: `docs/skills/components/touchpoints.yml` |
| `tsconfig.test.json` header | refers to `.eslintrc.cjs` | file is `eslint.config.cjs` |

## Code vs AGENTS.md standards (debt, not precedent)

- Undeclared imports: `snap-store-mobx/src/Cart/CartStore.ts` (event-manager at runtime);
  snap-controller → `@athoscommerce/beacon` (types, not `import type`); snap-platforms → client,
  event-manager types; snap-toolbox imports its own `package.json`.
- `console.*` instead of `this.log`: `AbstractController.ts` (init), `SnapTemplates.tsx`,
  `NetworkCache.ts`, `Snap.tsx`.
- Hardcoded colours / text in default styles: Button, Checkbox, Pagination.
- Test anti-patterns: `docs/skills/testing/checklist.yml` → `anti_patterns_in_tree`.

## Docs vs code

- Not in `documents.js`: `snap-controller/src/Abstract/README.md`, `snap-toolbox/src/debounce/README.md`.
- `snap-controller/src/Abstract/README.md` documents an `environment` getter/setter that does not exist.
- `snap-controller/README.md` services list omits `tracker` and `quickviewManager`.
- `Snap.tsx` comment "keep in sync with SearchController.ts:156" is stale.
