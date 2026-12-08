---
name: snap-docs-update
description: Update Snap documentation to match a code change — component readme.md, Storybook stories and argTypes, package and controller READMEs, integrator docs/*.md, lang files, docs/documents.js and docs-sitemap.json — or audit docs against the code. Use after changing a prop, config option, default, event, lang key, export or behaviour, when asked to "update the docs", "sync readme", or "regenerate the sitemap", and before a PR that touched consumer-facing surfaces.
argument-hint: "[--base <ref>] [path]"
---

# Docs update

Router into [`docs/skills/docs-updates/README.md`](../../../docs/skills/docs-updates/README.md); the
rules are [`/AGENTS.md` → Docs move with the code](../../../AGENTS.md#docs-move-with-the-code) and
[`docs/AGENTS.md`](../../../docs/AGENTS.md). Per Constitution §11 this file points; it does not restate.

Scope: **$ARGUMENTS**. The default is the diff vs `origin/develop`, working tree included.

**Pre-flight first** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
process doc's section for this task, or say in one line that it can't be read.

## Steps (from `docs-updates/README.md`)

| # | Step | Section |
|---|---|---|
| 1 | List every consumer-facing change in the diff | §1 |
| 2 | Map each one to the docs that describe it, and grep for every other mention | §2 |
| 3 | Edit: examples valid against current types, defaults and caveats stated, removed things removed | §3 |
| 4 | Register new pages in `docs/documents.js`; `npm run build:sitemap` when stories, readmes or READMEs changed | §4 |
| 5 | `npm run build:sitemap -- --check` and `npm run typecheck:tests` (stories are type-checked) | §5 |

When a **convention, command or CI step** changed, also update the owning `AGENTS.md` and the matching
`docs/skills/` leaf (Constitution §11).

## Report

A table of code change → doc file → what was updated, the commands run, and anything left undocumented
with the reason. Pre-existing mismatches you notice but didn't cause go in the report (and
[`reference/known-drift.md`](../../../docs/skills/reference/known-drift.md) if the developer agrees),
not into this diff.
