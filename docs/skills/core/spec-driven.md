# Spec-driven development: which route a change takes

[GitHub Spec Kit](https://github.com/github/spec-kit) is installed in this repo. It answers a
different question from the rest of `docs/skills/`. Those files say **how code is written here**;
Spec Kit says **how a change travels from request to merge**. Each route writes its reasoning into
the repo (`specs/NNN-<name>/`, `specs/tiny/<name>.md` or `.specify/bugs/<slug>/`), so the reviewer
reads it in the PR instead of it being lost in a chat window.

This file is the authority on **which route a change takes**. The commands are generated into
`.claude/skills/speckit-*` and `.github/skills/speckit-*` and know nothing about Snap; this file and
[`.specify/memory/constitution.md`](../../../.specify/memory/constitution.md) bind them.

## The decision

| Route | Use it for |
|---|---|
| **Direct**: just make the change | a one-line fix · a typo or docs-only fix · a routine dependency bump · a new prop on one component that follows a sibling's pattern · a new toolbox utility · a bug with a known cause · test-only work |
| **Small change**: `/speckit-tinyspec-tinyspec` → `/speckit-tinyspec-implement` | a small enhancement inside **one package**, not on the *Spec first* list, where the reviewer benefits from a written plan. Roughly up to five files. |
| **Bug triage**: `/speckit-bug-assess` → `/speckit-bug-fix` → `/speckit-bug-test` | a bug whose **cause is not yet known** (an integrator report, a broken implementation, a stack trace) where the correct behaviour is not in question. **Reported on a customer site?** Start with `/snap-bug` ([`bugs.md`](../bugs.md)), which finds the site's snapp and triages before this route |
| **Spec first**: `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement` | a new component **family** or Snap Templates template · a new controller type, store or client endpoint · a new Snap Templates plugin or platform · a change to a **released public surface** (Constitution §2), especially a breaking one · a new workspace package · anything spanning more than one package · anything whose requirements are not settled |

**The table decides first.** A change on the *Spec first* list stays there **even when you can name
the sibling and predict the whole file map**. On those changes the risk is in the public interface
and the requirements, not in the layout.

**For anything the table does not list**, use this tiebreaker. If you can name the sibling to copy
([`copy-from.yml`](./copy-from.yml)) **and** state the file list ([`touchpoints.yml`](./touchpoints.yml))
in one message, go direct. Constitution §8 already requires that file list and a go-ahead, so a
direct change is still planned, just without the ceremony.

**A bug that needs to decide what the correct behaviour is goes Spec first, not Bug triage.** That
is an unsettled requirement that looks like a bug. Bug triage is for finding a cause, not for choosing
an outcome.

**Every route starts with the pre-flight** in [`setup/manual-steps.md`](../setup/manual-steps.md). The
Direct and Bug triage routes can run as one [end-to-end run](./run-plan.md) when a snapp or a browser
check is involved; Spec first never does, because each of its steps is a review point.

## Rules every route follows

- **Clarify always stops for your answers.** `/speckit-clarify` asks up to five questions and
  `/speckit-tinyspec-clarify` up to three. Chained with other commands in one request, the stock command
  accepts its own recommended answers, so decisions you never made end up in `spec.md`. The constitution's
  Execution Constraints forbid that: answer each question yourself, then read the Clarifications list in
  `spec.md`.
- **"Do all tasks"** lets `/speckit-implement` run the remaining tasks without waiting between them, still
  one at a time, each test failing before its code change, stopping at the first failure.
- **No customer data in artifacts.** `specs/` and `.specify/bugs/` are committed, so write the ticket
  without site names, domains, siteIds or URLs. `/snap-self-review` checks it.

## How Spec Kit relates to the rest of docs/skills

1. **These docs always apply.** A plan that breaks an `AGENTS.md` standard or a Constitution article
   is wrong **at the plan stage**. Say so there rather than generating the code.
2. **The task list carries the touchpoints.** A `tasks.md` or tinyspec task list is incomplete unless
   it covers every [`touchpoints.yml`](./touchpoints.yml) entry the change crosses, **including tests,
   readme, stories, docs and the sitemap**.
3. **A spec does not exempt a diff from review.** *"It is in the spec"* is not an answer to a
   convention violation. [`self-review.md`](../self-review.md) applies on every route.
4. **Do not manufacture artifacts.** A direct change needs no `specs/` directory.

## The bug route

The three `/speckit-bug-…` commands come from Spec Kit's bundled `bug` extension. Each bug gets
`.specify/bugs/<slug>/` holding `assessment.md`, `fix.md` and `test.md`, and that directory is
committed with the fix.

- **The slug names the package and the symptom**, e.g. `autocomplete-stale-trending-terms`, not `bug-1`.
- **Assess reads; it never edits source.** For an implementation-specific report, reproduce in the
  demo or a co-developed snapp first ([`setup/snapps.md`](../setup/snapps.md)).
- **Check sibling paths.** A bug in Search often exists in Autocomplete or Recommendation too
  ([`AGENTS.md` → *Correctness*](../../../AGENTS.md#correctness)). The assessment says whether it does.
- **Fix confirms the file list first**, then works one file at a time. When the fix proves the
  assessment wrong, go back to assess rather than shipping a different fix under the old assessment.
- **The regression test is part of the fix**: a Jest test that fails before the change and passes after.
- **Test runs this repo's gates** from [`verify.yml`](./verify.yml). A reproduction it could not
  exercise keeps the result at `partial`.

## Small changes

`/speckit-tinyspec-tinyspec` writes one file, `specs/tiny/<name>.md`, holding context, plan and a
short task list, and `/speckit-tinyspec-implement` works from it. `/speckit-tinyspec-clarify` asks up
to three questions first.

- **This table routes, not `/speckit-tinyspec-classify`.** Its own rules send "fix a known bug" to
  TinySpec and default to it "when in doubt", and both disagree with this table. Its `before_specify` hook
  is therefore **disabled** in `.specify/extensions.yml`.
- **Implement stops for a go-ahead and works one file at a time** (constitution Execution
  Constraints). When finished, it appends a `## Verification` section to the tinyspec with the commands
  from [`verify.yml`](./verify.yml) and their results. Both are a local patch to the extension's
  `speckit.tinyspec.implement.md`, so the generated skills carry them.
- The extension is a **vetted, locally patched copy** of the community `tinyspec` extension (v1.0.0,
  upstream `Quratulain-bilal/spec-kit-tinyspec@be3628ec`), installed from a reviewed, pinned zip. Each
  patched command says what changed in its `LOCAL PATCH` comment. The community catalog is discovery-only.

## The constitution bridge

Spec Kit gates its phases on `.specify/memory/constitution.md`. In this repo that file is a **router
into [`CONSTITUTION.md`](../CONSTITUTION.md)**, not a second constitution.

**Never run `/speckit-constitution`.** It regenerates that file from a template. The override at
`.specify/templates/overrides/constitution-template.md` means an accidental run regenerates the router
rather than inventing principles. The safe path is still to amend `CONSTITUTION.md` and update the
router by hand, in the same commit.

Snap-specific wording for generated documents lives in `.specify/templates/overrides/` (plan, tasks
and constitution templates), which the template resolver prefers and `specify upgrade` does not touch.
Never edit a generated `SKILL.md`; the next upgrade overwrites it.

## Who has it

| Assistant | Commands |
|---|---|
| Claude Code (`.claude/skills/speckit-*`) · GitHub Copilot (`.github/skills/speckit-*`) | 16 commands: nine core (`specify`, `clarify`, `plan`, `tasks`, `analyze`, `checklist`, `implement`, `converge`, `constitution`), three `bug`, four `tinyspec` |

Install state: `.specify/integration.json`, `.specify/integrations/*.manifest.json`,
`.specify/extensions.yml`, `.specify/extensions/.registry`, `.specify/workflows/workflow-registry.json`.
Spec Kit version: 1.4.9 (upgrade steps: [`assistant-framework.md` §5](../assistant-framework.md#5-spec-kit-maintenance)).

## Maintenance notes

- **Extension skills are generated for the default integration only** (Copilot). `specify extension
  add` or `update` can leave Claude without them. To regenerate Claude's copies:
  `specify integration use claude && yes | specify extension add <id> --force && specify integration use copilot`.
  Since 1.4.3 these commands keep `.specify/scripts/bash/*.sh` executable; still check that
  `git diff --summary` shows no mode change.
- **Never install an extension with `--dev`.** It symlinks skills into a cache that breaks on
  Windows checkouts.
- **Not installed here**: repo-local `security`, `infra`, `refactor` and `code-cleanup` extensions
  written for other repositories. They route into those repos' docs. Port one only after rewriting its
  commands to route into this folder.
- **Changing an extension command**: edit its source under `.specify/extensions/<name>/commands/` and
  record the change in its `LOCAL PATCH` comment. Then regenerate: `specify integration use claude` for
  Claude's copies, and `specify integration upgrade copilot` for Copilot's (`use copilot` only switches the
  default and doesn't re-render). Finish with Copilot as the default, and check both folders have the
  change.
- **No issue-creation command is installed.** Spec Kit 1.3.0 moved `/speckit-taskstoissues` out of core
  into the `github` extension, which this repo doesn't install. If it is ever added, Constitution §8
  applies: it runs only when the developer asks for it explicitly.
