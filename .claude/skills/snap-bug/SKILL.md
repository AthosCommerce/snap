---
name: snap-bug
description: Investigate a bug reported on a customer site, from a pasted message, a Slack thread or a ticket. Find the site's snapp in snap-implementations, check whether a newer release already fixes it or the site's own code causes it, then after one go-ahead clone the snapp into packages/snapps/, reproduce on the released Snap version and then on local Snap, write a failing test, fix it, prove the fix on the demo store, the snapp and (when asked) the live site, and clean up. Use for "this site has a bug", "customer reports X is broken", "can you reproduce this", "why does <site> show Y".
argument-hint: "<bug report text | Slack thread link | ticket> [--site <domain or siteId>]"
---

# Reported bug

Router into [`docs/skills/bugs.md`](../../../docs/skills/bugs.md), which is authoritative. Per
Constitution §11 this file sequences; it does not restate.

Report: **$ARGUMENTS**. If it's empty, ask for the report.

## Steps

Runs as one [end-to-end run](../../../docs/skills/core/run-plan.md): steps 0–3 are read-only, step 4 is the
**one go-ahead**, and steps 5–9 then run without waiting, stopping only at the run plan's stop conditions.

0. **Pre-flight** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
   process doc (real-site check, clean-up and access sections), or say in one line that it can't be read.
   Run `npm run doctor` (with `-- --live` if a live-site check is wanted) and note which dev servers are up.
1. **Read the report** (guide §1). Extract the site, page URL, symptom, expected behaviour, steps, and
   device or browser. If it's a Slack link and a Slack tool is connected, read the thread. If something
   essential is missing, draft the questions for the reporter and stop.
2. **Find the snapp remotely** (guide §2) with `gh`: the repo by domain, by name search, or by siteId. Read its
   `package.json` for the Snap version, line (`@athoscommerce` vs `@searchspring`), distribution and
   platform. Stop if it's on the `@searchspring` line.
3. **Triage** (guide §3):
   - Is it already fixed? Check the changelog and `git log v<site-version>..origin/develop -- <path>`.
   - Is it the site's own code? Scan its config, custom components, overrides, CSS and plugins, remotely.
   - Does it reproduce on the matching demo store? Use `/snap-manual-test` steps.

   Report the verdict with evidence. If it's already fixed or in the site's code, go to step 9.
4. **Show the run plan and wait for the one go-ahead** ([`run-plan.md` §2](../../../docs/skills/core/run-plan.md#2-the-run-plan-the-one-go-ahead)):
   manual steps you must do first, every state-changing command (clean-up of any old snapp, clone, the two
   installs, the version edit, build, background dev servers), the test and fix files as far as they're
   known, the test targets (demo, mockup, and live only if asked), clean-up and the stop conditions.
5. **Clone and reproduce** (guide §5):
   - Phase A, the released version: run with the snapp's pinned version. The doctor's version and link
     failures are expected in this phase. Reproduce on the mockup at `https://localhost:3333/...`, and on the
     live site through Snapfu if asked ([`testing/manual.md` §4](../../../docs/skills/testing/manual.md#4-live-storefront-checks)).
   - Phase B, local Snap: align versions to `lerna.json` and run `clean`, `install` and `build`; the doctor
     must pass. Reproduce again. **Gone** → already fixed on `develop`: stop with that verdict.

   Record the exact steps: they become the test and the manual check.
6. **Narrow and write a failing test** (guide §6): find the Snap code, then write a Jest (or Cypress) test with
   synthetic data via `/snap-unit-tests`. Run it and show it fails for the right reason. A fix file or sibling
   path not on the approved plan is a stop condition: show it and wait.
7. **Fix and prove it** (guide §7), one file at a time, with `snap-component` or `snap-core`, each reported:
   - the test passes, and so do the gates;
   - `/snap-manual-test` passes on the demo store, then on the Phase B mockup, then on the live site if asked;
   - `/snap-self-review` finds nothing, customer-data check included.
8. **Clean up** (guide §9): Snapfu off, stop the servers this run started, remove the snapp and its symlink,
   run `git checkout package-lock.json` and `npx nx reset`, revert temporary demo edits, and run the doctor.
   Keep the snapp only if the developer said so.
9. **Hand over** (guide §8):
   - the verdict and root cause;
   - the results table (reproduction before, checks after, per target);
   - a draft reply for the reporter;
   - the commit message and PR text (`fix:`, with `## How to test`, and no customer details);
   - for a fix in the site's code, the suggested change for the snapp's maintainers.

## Never, unless explicitly asked

Put a site name, domain, siteId, URL or customer data in anything committed or posted to this repo.
Commit, push or open a PR, here or in a snapp repo. Post the reply to the reporter. Commit
`package-lock.json` or anything under `packages/snapps/`.

## Report

One line per step as the run goes (`Phase · step ✅|❌ — what happened`), then: verdict (Snap bug on
`develop` · already fixed in `<version>` · the site's own code · can't reproduce) → evidence (versions, the
changelog or commit, the reproduction steps and results per target) → root cause → fix and test (if any) →
the draft reporter reply → the commit message and PR text → cleanup state → any manual steps left.
