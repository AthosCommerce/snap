---
name: snap-setup
description: Set up, verify or repair the Snap monorepo dev environment, or set up a Snap implementation ("snapp", a customer site repo from snap-implementations) under packages/snapps/ to co-develop against local Snap packages. Use for "set up the repo", "npm ci fails", "my changes don't show in the snapp", "link <site>.com", version alignment with lerna.json, universal bundle testing, setting up snapfu or the Snapfu extension, setting up the browser for live-site checks, or running npm run doctor.
argument-hint: "[snapp-name | git-url | --live | snapfu]"
---

# Setup

Router into [`docs/skills/setup/`](../../../docs/skills/setup/README.md), which is authoritative. Per
Constitution §11 this file points; it does not restate.

Target: **$ARGUMENTS**. Empty means the monorepo environment only. A name or URL means a snapp under
`packages/snapps/<name>/` ([`setup/snapps.md`](../../../docs/skills/setup/snapps.md)). `--live` means the
browser for live-storefront checks ([`testing/manual.md` §4](../../../docs/skills/testing/manual.md#4-live-storefront-checks)).
`snapfu` means the snapfu CLI and the Snapfu extension ([`contributing.md` §0–1](../../../docs/skills/contributing.md#0-the-ecosystem-what-lives-where)).

## Steps

0. **Pre-flight** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
   process doc's setup and access sections, or say in one line that it can't be read.
1. **Diagnose first**: `npm run doctor -- --json` (add `--snapp <name>` for a snapp, `--live` for the live-check
   browser). It is read-only and every failing check carries its fix.
2. **Plan the fixes** from the failing checks and the matching section of
   [`setup/README.md`](../../../docs/skills/setup/README.md) or [`setup/snapps.md`](../../../docs/skills/setup/snapps.md).
   Show the command list before running it.
3. **Get a go-ahead before anything that deletes or rewrites state.** That includes `npm run clean`
   (removes every `node_modules` and the root lockfile), `npm install` (rewrites `package-lock.json`),
   `git clone` into `packages/snapps/` (after removing any previous snapp, `snapps.md` → *Cleaning up*), editing
   a snapp's `package.json` (a different repo, with its own git), `npm install -g snapfu`, the Chromium
   download, writing `~/.config/playwright-mcp/snap-snapfu.json` and `claude mcp add`. One go-ahead may
   cover the whole list. `npm ci` and `npm run build` are safe to run when the doctor asks for them.
   The steps in [`manual-steps.md` §2](../../../docs/skills/setup/manual-steps.md#2-steps-only-you-can-do)
   (loading Snapfu into your own Chrome, `snapfu login`, restarting Claude Code) are the developer's: list
   them, don't attempt them.
4. **Run, then re-run the doctor** until it shows 0 failing.
5. **For a snapp**, finish with how to run it (terminal A watcher, terminal B `npm run dev` in the snapp,
   https://localhost:3333) and how to see it on the site (mockups, the Snapfu extension in your Chrome, or a
   Claude-run live check), from `snapps.md`.

## Report

Doctor before/after, the commands run, and anything left for the developer: accepting the self-signed
certificate, not committing the regenerated root `package-lock.json`, and reverting a universal-bundle
`include` patch in the snapp before pushing it.
