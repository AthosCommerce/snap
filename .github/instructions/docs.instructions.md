---
applyTo: "docs/*.md,**/README.md,**/readme.md,**/*.stories.tsx,**/*.mdx,docs/documents.js,docs-sitemap.json"
---

# Docs: review checklist

Condensed from `docs/AGENTS.md` and root `AGENTS.md` *Docs move with the code* (authoritative), and
`docs/skills/docs-updates/README.md`. These pages are published to external integrators.

## Valid findings
- **An invalid example**: config keys, values, theme variable paths or imports that don't match the current types; an example that wouldn't work when copied.
- Behaviour, defaults or events described that the code doesn't have, or the docs left stale after the code changed in this PR.
- Defaults, supported values, sent events or caveats not stated for a new option.
- Internal-only methods or internal tooling documented on an integrator page.
- The same topic explained in a second place instead of linking to its canonical section.
- Placeholders that don't look like placeholders.
- A new `docs/*.md` page or package README not registered in `docs/documents.js`, or registered at a point in the nav where the prev/next reading order makes no sense.
- An image outside the root `images/` folder, or referenced by a root-relative path (`/images/...`) instead of its GitHub URL (`https://github.com/athoscommerce/snap/blob/main/images/<file>?raw=true`).
- A story title, readme import, package README or `documents.js` changed without a regenerated `docs-sitemap.json` (CI's `build:sitemap --check` fails).
- Story argTypes `defaultValue` not equal to the component's real default; argTypes missing for a new prop; story mutating store data to fake a state (use a query or background filter).
- Component `readme.md` missing a `### prop` section for a new prop, or missing a `## Lang` table update.
- Examples not modelling good practice: dynamic `import()` for component registration, typed `.tsx`, current tracking methods.

## Not findings
- Repo-internal docs (`AGENTS.md`, `docs/skills/**`) don't follow integrator-page rules; see `agentic.instructions.md`.
- Pre-existing doc issues listed in `docs/skills/reference/known-drift.md`, unless this PR touches them.
