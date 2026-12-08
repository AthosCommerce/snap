---
name: snap-unit-tests
description: Generate, extend or fix Jest unit tests in the Snap monorepo so they match house style — component tests (render + .ss__ classname queries, userEvent, disableStyles, theme trio, lang loop, a11y), hook probes, controller tests (MockClient + seven services + uuid id), store tests (MockData.searchMeta), client tests (whatwg-fetch + fetch spy, exact URL), toolbox and plugin tests. Use for any *.test.ts(x), "write tests for", "add coverage", a missing regression test, or a test failing for harness reasons.
argument-hint: "[file or folder | --changed]"
---

# Unit tests

Router into [`docs/skills/testing/`](../../../docs/skills/testing/README.md); the rules are
[`/AGENTS.md` → Tests / Testing](../../../AGENTS.md#tests). Per Constitution §11 this file points; it
does not restate.

Target: **$ARGUMENTS**. With no argument, or with `--changed`, the targets are the source files changed
vs `origin/develop` (`git diff --name-only origin/develop...HEAD`, plus untracked files). For each one,
the test is the `X.test.ts(x)` next to it.

**Pre-flight first** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
process doc's section for this task, or say in one line that it can't be read.

## Read in this order

| # | File | Why |
|---|---|---|
| 1 | [`testing/README.md`](../../../docs/skills/testing/README.md) | config, MockData / MockClient, fetch mocking, naming |
| 2 | [`testing/recipes.md`](../../../docs/skills/testing/recipes.md) | the archetype and its **reference file**: open that file and copy its shape |
| 3 | [`testing/checklist.yml`](../../../docs/skills/testing/checklist.yml) | done-when, anti-patterns in the tree to **not** copy, non-findings |

## Steps

1. **Read the subject** and list its behaviours: each prop/option, branch, event, callback, error path,
   lang key and classname modifier. For a bug fix, write the failing case first.
2. **Pick the archetype** from `recipes.md`, open its reference file, and match imports, setup and naming.
   If the subject already has a test file, extend it in the same style.
3. **Write one `it` per behaviour** with exact assertions and the "before" state. Use fixtures from
   `@athoscommerce/snap-shared`; add a fixture file rather than inline JSON when none fits.
4. **Run it**: `npx jest <test file>` from the repo root, then `npm run typecheck:tests`. For a
   regression test, confirm it fails with the fix reverted (say so in the report).
5. **Check `checklist.yml` `done_when`.** No `it.only`, `debug()`, `console.log`, fixed waits or
   unrestored fake timers.

## Report

List each test file written or changed, the behaviours covered, the commands run and their results,
and any behaviour you could not test and why (e.g. "no precedent: proposed shape"). Don't change
production code to make a test pass. If the subject looks wrong, report it instead.
