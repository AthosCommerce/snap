---
name: snap-setup
description: Set up, verify or repair the Snap monorepo dev environment, or set up a Snap implementation ("snapp", a customer site repo from snap-implementations) under packages/snapps/ to co-develop against local Snap packages. Use for "set up the repo", "npm ci fails", "my changes don't show in the snapp", "link <site>.com", version alignment with lerna.json, universal bundle testing, or running npm run doctor.
argument-hint: "[snapp-name | git-url]"
---

# Setup

Router into [`docs/skills/setup/`](../../../docs/skills/setup/README.md), which is authoritative. Per
Constitution §11 this file points; it does not restate.

Target: **$ARGUMENTS**. Empty means the monorepo environment only. A name or URL means a snapp under
`packages/snapps/<name>/` ([`setup/snapps.md`](../../../docs/skills/setup/snapps.md)).

## Steps

1. **Diagnose first**: `npm run doctor -- --json` (add `--snapp <name>` for a snapp). It is read-only
   and every failing check carries its fix.
2. **Plan the fixes** from the failing checks and the matching section of
   [`setup/README.md`](../../../docs/skills/setup/README.md) or [`setup/snapps.md`](../../../docs/skills/setup/snapps.md).
   Show the command list before running it.
3. **Get a go-ahead before anything that deletes or rewrites state.** That includes `npm run clean`
   (removes every `node_modules` and the root lockfile), `npm install` (rewrites `package-lock.json`),
   `git clone` into `packages/snapps/`, and editing a snapp's `package.json` (a different repo, with its
   own git). `npm ci` and `npm run build` are safe to run when the doctor asks for them.
4. **Run, then re-run the doctor** until it shows 0 failing.
5. **For a snapp**, finish with how to run it (terminal A watcher, terminal B `npm run dev` in the snapp,
   https://localhost:3333) and how to see it on the site (mockups or the Snapfu extension), from `snapps.md`.

## Report

Doctor before/after, the commands run, and anything left for the developer: accepting the self-signed
certificate, not committing the regenerated root `package-lock.json`, and reverting a universal-bundle
`include` patch in the snapp before pushing it.
