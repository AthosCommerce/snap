---
name: snap-manual-test
description: Write a step-by-step test plan with demo store, Storybook, snapp mockup or live storefront links for the current change, then run it in a visible browser step by step (Playwright MCP, with the Snapfu extension for live sites), reporting each step. Falls back to handing over the plan when no browser is available. Use for "test this on the demo store", "check it on the live site", "how do I test this change", "verify the fix in the browser", "reproduce this bug", or the How to test section of a PR.
argument-hint: "[--changed | --base <ref> | PR number | what to test] [--plan-only] [--steps 2-5]"
---

# Manual test

Router into [`docs/skills/testing/manual.md`](../../../docs/skills/testing/manual.md), which is
authoritative: the demo map, deep-link formats, plan format and run procedure. Per Constitution §11 this
file sequences; it does not restate.

Target: **$ARGUMENTS**. If empty, use `--changed` (the working tree against `develop`).

## Steps

0. **Pre-flight** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
   process doc's testing sections, or say in one line that it can't be read.
1. **Understand the change.** Read the diff (`git diff develop...HEAD` plus the working tree, or the PR's
   diff), and the bug report if it's a fix. List the user-visible behaviour that changed, and the
   surfaces it could break (sibling controllers, other stores, themes, mobile).
2. **Write the plan** (guide §2): numbered steps, each with a clickable link from the demo map in §1, an
   action and an exact expected result. Include the edge cases the code suggests, a "didn't break" step,
   a mobile step for visual changes, and for a bug the reproduction. Mark any temporary demo config edit
   **revert after**. Order the targets demo store → snapp mockup → live storefront (guide §1); include the
   live site only when the request or an approved [run plan](../../../docs/skills/core/run-plan.md) names it.
   **Show the plan.** With `--plan-only`, stop here.
3. **Check the environment.** Demo up? Use `curl -sk -o /dev/null -w '%{http_code}' https://localhost:2222/snap/`.
   If it isn't, ask before starting `npm run dev` (run it in the background); `EADDRINUSE` means it's already
   running. For Storybook steps, check 6006 the same way (`npm run storybook:preact`); for a snapp, check
   `https://localhost:3333/bundle.js`.
4. **Check the browser.** If the Playwright MCP tools (`browser_navigate` …) aren't available, say why (server
   not approved in `.mcp.json`, no display, or no MCP in this assistant). Then hand over the plan as a
   checklist to run by hand, and stop. For a live-site step, run `npm run doctor -- --live`: if the Snapfu
   browser isn't set up, list the guide §4 setup (Claude's steps and the restart that's yours), run only the
   other targets, and hand over the live steps.
5. **Run it, one step at a time** (guide §3), in the visible window: navigate → act → snapshot → compare with
   Expect → check the console, and the network for tracking or URL steps. After **each** step print one line:
   `Step n ✅|❌ — what was seen`. Take a screenshot on failure or for visual results. On ❌, stop and ask:
   continue, or fix first. With `--steps`, run only those. **Live site**: turn Snapfu on (guide §4), reload,
   and confirm `bundle.js` came from `localhost:3333` before any other live step; use the stuck-check table
   when the page fights back.
6. **Clean up.** Turn Snapfu off if it was turned on, close the browser (`browser_close`), list any temporary
   demo edits to revert, and leave the developer's own dev servers running.

## Never, unless explicitly asked

Change source code during a run, start a second dev server on a busy port, commit, push, or test against
a live customer storefront the request didn't name. Never put a site's name, domain or IDs in the plan
that goes into the PR.

## Report

The plan (ready to paste as the PR's `## How to test`), then a results table
(`# | step | ✅/❌ | evidence`), screenshot paths, console errors seen, and the automated regression test the
change still needs (Constitution §6) if it isn't written yet.
