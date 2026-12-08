---
name: snap-bug
description: Investigate a bug reported on a customer site, from a pasted message, a Slack thread or a ticket. Find the site's snapp in snap-implementations, check whether a newer release already fixes it or the site's own code causes it, offer to clone the snapp into packages/snapps/, reproduce on the released Snap version and then on local Snap, write a failing test, fix it, and prove the fix on the demo store and the snapp. Use for "this site has a bug", "customer reports X is broken", "can you reproduce this", "why does <site> show Y".
argument-hint: "<bug report text | Slack thread link | ticket> [--site <domain or siteId>]"
---

# Reported bug

Router into [`docs/skills/bugs.md`](../../../docs/skills/bugs.md), which is authoritative. Per
Constitution §11 this file sequences; it does not restate.

Report: **$ARGUMENTS**. If it's empty, ask for the report.

## Steps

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

   Report the verdict with evidence. If it's already fixed or in the site's code, go to step 7.
4. **Clone and reproduce** (guide §5), only when triage can't settle it. **Ask before** cloning into
   `packages/snapps/` and before `npm install`.
   - Phase A, the released version: run with the snapp's pinned version. The doctor's version and link
     failures are expected in this phase.
   - Phase B, local Snap: align versions to `lerna.json` and run `clean`, `install` and `build`; the doctor
     must pass.

   Reproduce on the snapp's mockup at `https://localhost:3333/...`, in the browser if Playwright MCP is
   available. Record the exact steps.
5. **Narrow and write a failing test** (guide §6): find the Snap code, then write a Jest (or Cypress) test with
   synthetic data that fails now, via `/snap-unit-tests`. Show the plan, including sibling paths to check,
   and **wait for a go-ahead**.
6. **Fix and prove it** (guide §7), one file at a time, with `snap-component` or `snap-core`:
   - the test passes, and so do the gates;
   - `/snap-manual-test` passes on the demo store;
   - the Phase B mockup no longer reproduces the bug.
7. **Hand over** (guide §8):
   - the verdict and root cause;
   - a draft reply for the reporter;
   - the PR text (`fix:`, with `## How to test`, and no customer details);
   - for a fix in the site's code, the suggested change for the snapp's maintainers.
8. **Clean up** (guide §9): stop the servers, remove the snapp and its symlink, run
   `git checkout package-lock.json` and `npx nx reset`, revert temporary demo edits, and run the doctor.

## Never, unless explicitly asked

Put a site name, domain, siteId, URL or customer data in anything committed or posted to this repo.
Commit, push or open a PR, here or in a snapp repo. Post the reply to the reporter. Commit
`package-lock.json` or anything under `packages/snapps/`.

## Report

Verdict (Snap bug on `develop` · already fixed in `<version>` · the site's own code · can't reproduce) →
evidence (versions, the changelog or commit, the reproduction steps and results) → root cause → fix and
test (if any) → the draft reporter reply → the PR text → cleanup state.
