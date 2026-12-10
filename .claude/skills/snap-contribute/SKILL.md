---
name: snap-contribute
description: Walk one change to Snap end to end, from a fresh clone or branch to a ready-to-open PR into develop. Use for "I want to add/fix X in snap", "start a new feature", "how do I contribute this", "check my change on a real site", or questions about the surrounding repos (snapfu CLI, snapfu-extension, snapfu-library, scaffolds, snap-implementations snapps, snap-action) and how a change reaches a live site.
argument-hint: "<what you are changing, e.g. 'add a hideIcon prop to Button' | 'fix facet slider rounding'>"
---

# Contribute

Router into [`docs/skills/contributing.md`](../../../docs/skills/contributing.md), which is
authoritative. Per Constitution §11 this file sequences; it does not restate.

Change: **$ARGUMENTS**. If empty, ask what the change is, or answer the ecosystem question from
section 0 of the guide and stop. If it's a bug reported on a customer site, hand over to the `snap-bug`
skill, which finds the site's snapp and triages first.

## Steps

0. **Pre-flight** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
   process doc, or say in one line that it can't be read. List any manual steps this change will need.
1. **Environment.** Run `npm run doctor`. If anything fails, hand over to the `snap-setup` skill and come
   back when it shows 0 failing. Make sure the Snapfu extension is loaded (guide §1).
2. **Route and plan** (guide §2). Pick the route in [`core/spec-driven.md`](../../../docs/skills/core/spec-driven.md),
   the sibling in [`core/copy-from.yml`](../../../docs/skills/core/copy-from.yml) and the file list in
   [`core/touchpoints.yml`](../../../docs/skills/core/touchpoints.yml). Name which public surfaces change
   (Constitution §2) and whether snapps will need a patch step (guide §0). **Show the plan and wait
   for a go-ahead.** For a bug, reproduce it on the demo store first with `/snap-manual-test` (the
   reproduction steps only), so the same steps can prove the fix later.
3. **Branch** from an up-to-date `develop`: `feat/<short-name>` or `fix/<short-name>`. Suggest the name.
   Create the branch only when asked or when the developer has already said to proceed.
4. **Implement** with the `snap-component` skill (components, props, lang, themes, hooks) or the
   `snap-core` skill (controllers, stores, client, URL, events, tracking, plugins), one task at a time.
   Then tests via `/snap-unit-tests --changed` and docs via `/snap-docs-update`.
5. **Local check** (guide §4). Run the gates (`npm run lint && npm run typecheck:tests && npm run test:core`,
   plus [`core/verify.yml`](../../../docs/skills/core/verify.yml) conditionals). Then run `/snap-manual-test`:
   it writes the test plan with demo store and Storybook links, and runs it step by step in a visible
   browser, or hands the plan over when no browser is available. If a temporary demo config edit helps,
   make it, label it **do not commit** and list it for revert.
6. **Real-site check** (guide §5), only when the change affects what a site renders and the developer
   wants it. Run it as one [end-to-end run](../../../docs/skills/core/run-plan.md): show the run plan (line
   check (`@athoscommerce`), clean-up of any old snapp, clone, version match, `clean && install && build`,
   `npm run doctor -- --snapp <name>`, the addition to the **existing** overrides, dev servers, mockup, then
   the live site through Snapfu), get **one** go-ahead, then run it to the end, stopping only at its stop
   conditions. Claude drives the live site itself when the Snapfu browser is set up
   ([`testing/manual.md` §4](../../../docs/skills/testing/manual.md#4-live-storefront-checks)); otherwise it
   hands over those steps.
7. **Clean up** (guide §6). Revert the temporary demo edits, remove the snapp and its symlink, run
   `git checkout package-lock.json` and `npx nx reset`. Confirm `git status` shows only intended files and
   `npm run doctor` passes.
8. **Self-review** with `/snap-self-review` and fix what it finds.
9. **Hand over** (guide §7). Give the conventional commit message(s) for `npm run commit` and the PR text
   (target `develop`: summary, public interface changes, breaking or not, snapp patch impact, and a
   `## How to test` section with the test plan and its results).

## Never, unless explicitly asked

Commit, push, open the PR, or touch a snapp's git. Commit anything under `packages/snapps/`, the
regenerated `package-lock.json`, or the temporary demo config. Replace a snapp's overrides object.
Put internal access details (credentials, internal channels, private links) in this public repo.

## Report

Plan → files changed → gates (pass/fail with output) → what was checked in Storybook, the demo or a
site, and by whom → cleanup state → self-review result → commit message and PR text, ready to paste.
