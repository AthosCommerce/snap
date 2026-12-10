---
description: "Task list template for feature implementation (Snap override)"
---

# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: **Required, not optional** (Constitution §6, [`AGENTS.md`](../../AGENTS.md#tests)). Tests are a
touchpoint of every change ([`core/touchpoints.yml`](../../docs/skills/core/touchpoints.yml)).
[`testing/checklist.yml`](../../docs/skills/testing/checklist.yml) defines done, and
[`testing/recipes.md`](../../docs/skills/testing/recipes.md) gives the skeleton per archetype. Generate the
test tasks **whether or not the spec asked for them**. Where there is truly no precedent
(`checklist.yml` → `no_precedent`), name the gap as a task; don't omit it.

**Docs**: docs move with the code (§7). Every user-visible change has a docs task from
[`docs-updates/README.md`](../../docs/skills/docs-updates/README.md) (README, stories, `docs/`, `docs-sitemap.json`).

**Organization**: tasks are grouped by user story so each can be implemented and reviewed on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: files that *could* change independently. **See Execution: this repo doesn't run them in parallel.**
- **[Story]**: the user story this task belongs to (US1, US2…)
- Every task names an exact file path

## Path Conventions

Don't invent a layout. Take every path from the plan's Structure Decision, which comes from
[`core/copy-from.yml`](../../docs/skills/core/copy-from.yml) and the area checklist in
[`core/touchpoints.yml`](../../docs/skills/core/touchpoints.yml). Tests sit beside the code
(`Foo.tsx` → `Foo.test.tsx`).

## Execution

**One task, one file, then stop and report** (Constitution §8). This overrides any `/speckit-…`
instruction to run a whole phase or to launch `[P]` tasks together. Don't start the next task until the
previous one is confirmed, unless the developer said "do all tasks": then carry on without waiting,
still one task at a time, and stop at the first failure.

**No bootstrap tasks.** This is an established monorepo. Don't add tasks that create or "verify" ignore
files, linter configs, CI, package scaffolding or `npm install`. If the plan truly needs one, it belongs in
the plan's Complexity Tracking with a human go-ahead.

**No git or GitHub side effects** (commits, pushes, PRs, issues, including any Spec Kit command that creates them)
unless the developer explicitly asks.

---

## Phase 1: Setup

Only what this feature needs. Usually empty here; delete the phase if so.

- [ ] T001 [describe, with the exact path]

## Phase 2: Foundational

What every story depends on: types, store fields, config options, events, client changes. Follow
[`architecture/extending.yml`](../../docs/skills/architecture/extending.yml) for each.

- [ ] T002 [describe, with the exact path]

---

## Phase 3: User Story 1 - [Title] (Priority: P1) 🎯 MVP

**Goal**: [what this story delivers]

**Independent check**: [how a person sees it: Storybook story, demo store page, or snapp]

### Implementation for User Story 1

- [ ] T003 [US1] [implementation file]
- [ ] T004 [US1] [unit test beside it, per `testing/recipes.md` archetype]
- [ ] T005 [US1] [README / story / lang / theme touchpoints from the area checklist]

**Checkpoint**: Story 1 works and is tested on its own.

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

[Same structure as Story 1]

---

## Phase N: Polish & cross-cutting

- [ ] TXXX Docs: `docs/…` + `docs-sitemap.json` if a page was added ([`docs-updates/README.md`](../../docs/skills/docs-updates/README.md))
- [ ] TXXX Verify: gates in [`core/verify.yml`](../../docs/skills/core/verify.yml)
- [ ] TXXX Self-review: [`self-review.md`](../../docs/skills/self-review.md); record the interface changes and snapp patch impact for the PR description

## Dependencies

- Foundational blocks every story. Stories are independent of each other unless noted.
- Within a story: implementation → test → docs touchpoints, run one at a time.
