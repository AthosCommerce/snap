# Updating docs when code changes

Constitution §7: docs move with the code, in both directions, in the same PR. **The rules** are
[`/AGENTS.md` → *Docs move with the code*](../../../AGENTS.md#docs-move-with-the-code) and
[`/docs/AGENTS.md`](../../AGENTS.md) (accuracy, examples, writing for integrators). This page is the
procedure. Assistant entry points: `/snap-docs-update` (Claude Code) · `/docs-update` prompt (Copilot).

## 1. Find what changed

```bash
git fetch origin develop
git diff --name-only origin/develop...HEAD
git diff origin/develop...HEAD -- '*.ts' '*.tsx'
```

List every **consumer-facing** change in the diff: props, config options and defaults, theme or lang
keys, classnames, events, tracking methods, exports, behaviour an integrator can observe.
Internal-only changes need no docs.

## 2. Map each change to the docs that describe it

| Code changed | Docs to check | Published through |
|---|---|---|
| Component props / defaults / sub-components | `components/src/components/<Tier>/<X>/readme.md` · `X.stories.tsx` (argTypes, args) | Storybook + docs feed (`docs/generateFeed.js`) |
| Component lang keys | readme `## Lang` table · `src/Templates/Stores/library/languages/*.ts` · `docs/TEMPLATES_HOW_TO_TRANSLATIONS.md` · `docs/TEMPLATES_LOCALIZATION.md` | feed, docs site |
| Theme / layout defaults | `docs/TEMPLATES_THEMING.md` · `docs/TEMPLATES_CONFIG.md` · `docs/TEMPLATES_HOW_TO_{THEME_VARIABLES,LAYOUT_OPTIONS,TOOLBAR_LAYOUTS,AUTOCOMPLETE_LAYOUTS}.md` · `components/src/documentation/Theme/*.md` | docs site, feed |
| Templates config validation / ESLint rules (`packages/snap-preact/eslint`) | `docs/REFERENCE_CONFIG_VALIDATION.md` | docs site |
| Controller config option / event | `packages/snap-controller/src/<Type>/README.md` · `docs/SNAP_SEARCH.md`, `SNAP_CATEGORY_PAGES.md`, `SNAP_AUTOCOMPLETE.md`, `SNAP_FINDER.md`, `SNAP_RECOMMENDATIONS*.md` · `docs/REFERENCE_CONFIGURATION_MIDDLEWARE.md` | docs site |
| Tracking method / beacon event | controller README tracking section · `docs/SNAP_TRACKING.md` (overview) · `SNAP_TRACKING_AUTOMATIC.md` · `SNAP_TRACKING_MANUAL.md` · `SNAP_TRACKING_EVENTS.md` | docs site |
| Store field | `packages/snap-store-mobx/src/<Type>/README.md` | docs site |
| Client endpoint / config | `packages/snap-client/README.md` · `docs/SNAP_CLIENT.md` | docs site |
| URL manager | `packages/snap-url-manager/**/README.md` | docs site |
| Toolbox utility | `packages/snap-toolbox/src/<name>/README.md` · `packages/snap-toolbox/README.md` · `docs/documents.js` | docs site |
| Platform plugin | `packages/snap-platforms/<platform>/README.md` · `docs/TEMPLATES_PLUGINS.md` · `docs/TEMPLATES_HOW_TO_SHOPIFY_*.md` for Shopify | docs site |
| Snap / SnapTemplates feature (badges, quickview, variants, background filters, …) | both integration styles: `docs/SNAP_<FEATURE>.md` or `docs/REFERENCE_<FEATURE>.md` (Snap; quickview and variants are `REFERENCE_*`), and `docs/TEMPLATES_<FEATURE>.md` (Snap Templates) | docs site |
| Snap / SnapTemplates config | `docs/SNAP_*.md` · `docs/TEMPLATES_*.md` · `docs/REFERENCE_*.md` | docs site |
| A term integrators meet that isn't defined anywhere | `docs/GLOSSARY.md` | docs site |
| Build/deploy behaviour | `docs/BUILD_DEPLOY*.md` | docs site |
| Commands, CI, gotchas, conventions | `/AGENTS.md` and the nested `AGENTS.md` · `docs/skills/**` | repo only |

Find every mention, not just the obvious page:

```bash
grep -rn "<propOrOptionName>" docs packages --include=*.md --include=*.stories.tsx --include=*.mdx -l | grep -v node_modules
```

## 3. Edit

- **Accuracy first.** Every example must be valid against the current types: real config keys,
  valid values, correct theme variable paths, imports included. Check examples against the source
  ([`docs/AGENTS.md`](../../AGENTS.md)).
- **State defaults and caveats**: the default, the supported values, the events sent.
- **One canonical place per topic.** Link to it rather than repeating it.
- **Integrator pages don't document internal-only methods.**
- Removed things are removed from docs too: props, options, lang keys, story args, examples
  ([`AGENTS.md` → *Leftovers and scope*](../../../AGENTS.md#leftovers-and-scope)).
- Story argTypes `defaultValue` must equal the component's real default, and argType order is authoritative.
- Don't add markdown under `packages/snap-preact/components/src/` other than component `readme.md`,
  because the feed publishes it.
- **Images** go in the root `images/` folder and are referenced by their GitHub URL, never a
  root-relative `/images/...` path ([`docs/AGENTS.md` → Images](../../AGENTS.md#images)).

## 4. Register and regenerate

| When | Do |
|---|---|
| A new `docs/*.md` page or package README | register it in `docs/documents.js`, nested under its parent's `links` (pages nest up to three levels, e.g. Features → Recommendations → Profile Setup) |
| A page that must stay reachable but out of the nav (e.g. a legacy page) | `hidden: true` on its entry. Hidden pages are also skipped by the prev/next links |
| A story title / readme import, package README or `documents.js` changed | `npm run build:sitemap` and commit `docs-sitemap.json` (CI runs `--check`) |
| A new component | the story title + readme import decide its public URL, so regenerate the sitemap |

The order of entries in `documents.js` is the reading order: the prev/next links at the foot of each
page (`docs/paginateDocs.js`) follow it across the whole site, so place a new page where a reader
should meet it.

## 5. Check

```bash
npm run build:sitemap -- --check
npm run typecheck:tests          # type-checks *.stories.tsx too
```

Preview with `npm run dev:docs` (http://localhost:1111): check the nav entry, the prev/next links and
that images load from your checkout. Then re-read every changed doc against the code it describes.
**A doc that describes behaviour the code does not have is a bug**, and so is code whose documented
behaviour changed.

## Repo-internal docs

When a change alters a **convention, command, CI step or gotcha**, update the owning `AGENTS.md` and
the matching `docs/skills/` leaf and router in the same PR (Constitution §11). Pre-existing mismatches
are tracked in [`reference/known-drift.md`](../reference/known-drift.md).
