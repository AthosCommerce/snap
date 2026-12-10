---
name: snap-self-review
description: Self-review your own Snap branch before opening a pull request. Use when asked to check my changes, review my branch, "am I ready to push", or scan before raising a PR. Runs lint, typecheck:tests and test:core (plus sitemap / e2e when relevant), then checks touchpoints that fail silently, public-interface changes, AGENTS.md standards on changed lines, scope hygiene, tests and docs.
argument-hint: "[--base <ref>]"
---

# Self-review before a PR

Router into [`docs/skills/self-review.md`](../../../docs/skills/self-review.md), which is
authoritative. Per Constitution §11 this file points; it does not restate.

This is **your own branch**. Someone else's PR is `/snap-code-review`. The base is `origin/develop`
unless `$ARGUMENTS` names one.

## Run it in this order

| # | Step | Source |
|---|---|---|
| 0 | Pre-flight: the internal process doc's pre-PR section, or say it can't be read | [`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md) |
| 1 | Read the whole diff (+ untracked files) | `self-review.md` §1 |
| 2 | `npm run lint` · `npm run typecheck:tests` · `npm run test:core` (+ conditional checks) | §2 · [`core/verify.yml`](../../../docs/skills/core/verify.yml) |
| 3 | Completeness: the touchpoints that fail silently | §3 · [`core/touchpoints.yml`](../../../docs/skills/core/touchpoints.yml) |
| 4 | Standards on changed lines: interfaces, types, correctness, component rules, imports | §4 |
| 5 | Scope hygiene, including the **customer-data check** (run its commands; a hit is a finding) | §5 |
| 6 | Tests | §6 · [`testing/checklist.yml`](../../../docs/skills/testing/checklist.yml) |
| 7 | Docs | §7 · [`docs-updates/README.md`](../../../docs/skills/docs-updates/README.md) |
| 8 | PR: base, title, interface-change list | §8 |

## Reporting back

Lead with what is **wrong or missing**, each with file:line and the rule it breaks. Then the gate
results, then what you checked and found clean. If the branch has no test plan yet, end with one from
`/snap-manual-test --plan-only`, for the PR's `## How to test`. Skip the non-findings in
[Constitution §9](../../../docs/skills/CONSTITUTION.md). When in doubt, say nothing (§10).

**Stop at the report.** Don't fix anything unless asked. Never commit, push or open a PR: "am I ready
to push" is answered, not acted on. A draft PR description (with the interface-change list) is welcome
as text.
