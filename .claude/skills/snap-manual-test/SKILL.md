---
name: snap-manual-test
description: Write a step-by-step test plan with demo store and Storybook links for the current change, then run it in a visible Chrome window step by step (Playwright MCP), reporting each step. Falls back to handing over the plan when no browser is available. Use for "test this on the demo store", "how do I test this change", "verify the fix in the browser", "reproduce this bug", or the How to test section of a PR.
argument-hint: "[--changed | --base <ref> | PR number | what to test] [--plan-only] [--steps 2-5]"
---

# Manual test

Router into [`docs/skills/testing/manual.md`](../../../docs/skills/testing/manual.md), which is
authoritative: the demo map, deep-link formats, plan format and run procedure. Per Constitution §11 this
file sequences; it does not restate.

Target: **$ARGUMENTS**. If empty, use `--changed` (the working tree against `develop`).

## Steps

1. **Understand the change.** Read the diff (`git diff develop...HEAD` plus the working tree, or the PR's
   diff), and the bug report if it's a fix. List the user-visible behaviour that changed, and the
   surfaces it could break (sibling controllers, other stores, themes, mobile).
2. **Write the plan** (guide §2): numbered steps, each with a clickable link from the demo map in §1, an
   action and an exact expected result. Include the edge cases the code suggests, a "didn't break" step,
   a mobile step for visual changes, and for a bug the reproduction. Mark any temporary demo config edit
   **revert after**. **Show the plan.** With `--plan-only`, stop here.
3. **Check the environment.** Demo up? Use `curl -sk -o /dev/null -w '%{http_code}' https://localhost:2222/snap/`.
   If it isn't, ask before starting `npm run dev` (run it in the background); `EADDRINUSE` means it's already
   running. For Storybook steps, check 6006 the same way (`npm run storybook:preact`).
4. **Check the browser.** If the Playwright MCP tools (`browser_navigate` …) aren't available, say why (server
   not approved in `.mcp.json`, no display, or no MCP in this assistant). Then hand over the plan as a
   checklist to run by hand, and stop.
5. **Run it, one step at a time** (guide §3), in the visible window: navigate → act → snapshot → compare with
   Expect → check the console, and the network for tracking or URL steps. After **each** step print one line:
   `Step n ✅|❌ — what was seen`. Take a screenshot on failure or for visual results. On ❌, stop and ask:
   continue, or fix first. With `--steps`, run only those.
6. **Clean up.** Close the browser (`browser_close`), list any temporary demo edits to revert, and leave the
   developer's own dev servers running.

## Never, unless explicitly asked

Change source code during a run, start a second dev server on a busy port, commit, push, or test against
a live customer storefront (that needs the Snapfu extension and stays manual: `contributing.md` §5).

## Report

The plan (ready to paste as the PR's `## How to test`), then a results table
(`# | step | ✅/❌ | evidence`), screenshot paths, console errors seen, and the automated regression test the
change still needs (Constitution §6) if it isn't written yet.
