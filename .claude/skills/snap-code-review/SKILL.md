---
name: snap-code-review
description: Review someone else's Snap pull request or diff against the Constitution and AGENTS.md standards. Use when asked to review PR #N, review this branch/diff, or check a contributor's change. Produces findings anchored to changed lines, each naming the rule broken, prioritising correctness, public-interface breaks, silent touchpoint misses, tests, types and docs; skips taste and pre-existing debt.
argument-hint: "<PR number | branch | diff range>"
---

# Code review

Router into [`docs/skills/code-review.md`](../../../docs/skills/code-review.md), which is
authoritative. Per Constitution §11 this file points; it does not restate.

Target: **$ARGUMENTS**. Get it with `gh pr view <n>` + `gh pr diff <n>`, or `git diff origin/develop...<branch>`.
With no target, ask which.

**Pre-flight first** ([`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md)): read the internal
process doc's section for this task, or say in one line that it can't be read.

## Read in this order

| # | File | Why |
|---|---|---|
| 1 | [`code-review.md`](../../../docs/skills/code-review.md) | priority order, finding format, non-findings |
| 2 | [`CONSTITUTION.md` §9–§10](../../../docs/skills/CONSTITUTION.md) | what is and is not a finding |
| 3 | the path-scoped checklists in [`.github/instructions/`](../../../.github/instructions/) matching the changed files | the same checklists Copilot applies on GitHub |
| 4 | [`reference/known-drift.md`](../../../docs/skills/reference/known-drift.md) | pre-existing debt that is not this PR's finding |

Deeper sources as a finding needs them: [`/AGENTS.md` Standards](../../../AGENTS.md#standards),
[`components/AGENTS.md`](../../../packages/snap-preact/components/AGENTS.md),
[`core/touchpoints.yml`](../../../docs/skills/core/touchpoints.yml),
[`testing/checklist.yml`](../../../docs/skills/testing/checklist.yml).

## Output

Findings first, most severe first, each `path:line`, then the defect, the rule, and a suggested fix. Then
a short "checked and clean" list. Optionally run `npx jest` on the changed tests if the branch is checked out.

**Draft only.** Posting review comments, approving or requesting changes on GitHub happens only when the
developer explicitly asks for it in this conversation (Constitution §8).
