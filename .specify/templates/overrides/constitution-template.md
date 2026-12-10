# Snap Constitution

**This file is a router, not the constitution.** The authoritative text is
[`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md) (11 articles), whose rules in turn
live in the `AGENTS.md` hierarchy ([`/AGENTS.md`](../../AGENTS.md) *Standards*,
[`components/AGENTS.md`](../../packages/snap-preact/components/AGENTS.md),
[`snap-preact/AGENTS.md`](../../packages/snap-preact/AGENTS.md), [`docs/AGENTS.md`](../../docs/AGENTS.md)).
This page names the gates so a Constitution Check can cite them; it does not restate any rule.
**Open the sources.** Where this file and those sources disagree, the sources win and this file is
the bug (§11).

> **To whoever is running `/speckit-constitution`:** this scaffold is deliberately placeholder-free
> apart from the version line. Do **not** invent principles to fill it or expand the sections below
> into restated rules. If Snap's principles have changed, amend
> [`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md) first, then adjust these pointers.


## Core Principles

Scope summaries only. Read the articles for content.

### I. Precedent Governs (NON-NEGOTIABLE)

§1. Every spec and plan names the sibling it copies
([`core/copy-from.yml`](../../docs/skills/core/copy-from.yml)) or states that no precedent exists.

### II. Public Interfaces Are Long-Term Commitments (NON-NEGOTIABLE)

§2–§3. Every consumer-facing surface the change adds, renames or removes (exports, props, config
options, theme/lang keys, classnames, events, tracking methods) is listed in the plan, with whether it
breaks a released surface. Extend an existing mechanism before adding a parallel one.

### III. Types Are Precise

§4. No new `any`, no forcing casts, `import type`, one home per type.

### IV. Complete Across Touchpoints, Tests And Docs Included

§5–§7. The files a change must touch are
[`core/touchpoints.yml`](../../docs/skills/core/touchpoints.yml). **Tests, readme, stories, docs and
the sitemap are touchpoints, not extras.**

### V. Planned, Incremental, Confirmed, and the Developer Owns Git

§8. The file list is agreed before code is written; implementation proceeds one file at a time.
Which route a change takes is [`core/spec-driven.md`](../../docs/skills/core/spec-driven.md).

## Execution Constraints On Spec Kit Commands

These bind the generated `/speckit-…` commands, which are vendored and know nothing about Snap. Where a
command's own text conflicts with this section, **this section wins**.

0. **Pre-flight first.** Before any `/speckit-…` command, do the pre-flight in
   [`docs/skills/setup/manual-steps.md`](../../docs/skills/setup/manual-steps.md): read the internal process
   doc, or say it can't be read.
1. **One task at a time.** §8 overrides any instruction to execute a whole phase or to run `[P]` tasks
   in parallel. Implement one task, report it, wait before continuing, unless the developer said to run
   them all ("do all tasks") or approved a run plan that lists them. Then continue without waiting, still
   one task at a time, and stop at the first failure.
2. **No project bootstrap.** This is an established monorepo. Do not create, "verify" or append to
   ignore files, lint/Prettier/TS/Jest configs, CI workflows, package manifests or scaffolding that the
   approved plan did not list.
3. **The agreed file list is the boundary.** Touching a file outside it needs the same confirmation.
4. **No git or GitHub side effects** (commit, push, branch, PR, issues, including any Spec Kit command that creates them)
   unless the developer explicitly asks in the current conversation.
5. **Never edit a generated `SKILL.md` or a versioned template.** Repo wording belongs in
   [`.specify/templates/overrides/`](../templates/overrides/).
6. **Clarify questions are the developer's.** `/speckit-clarify` (and `/speckit-tinyspec-clarify`) stop
   for each answer, even when chained with other commands in one request. Never accept a recommended
   answer on the developer's behalf.
7. **No customer data in Spec Kit artifacts.** `specs/` and `.specify/bugs/` are committed: no site
   names, domains, siteIds or customer URLs.

## Review Standard

§9–§10: a finding names the file, the changed line and the rule; silence beats a wrong comment.
Per-path checklists: [`.github/instructions/`](../../.github/instructions/).

## Verification Gates

No phase is complete while the `before_pr` checks in
[`core/verify.yml`](../../docs/skills/core/verify.yml) fail. Before a PR, run
[`self-review.md`](../../docs/skills/self-review.md).

## Governance

`docs/skills/CONSTITUTION.md` supersedes this file and every other assistant router in the repo.
**Do not run `/speckit-constitution`.** The override at
`.specify/templates/overrides/constitution-template.md` makes an accidental run regenerate this router,
but the safe path is to amend `docs/skills/CONSTITUTION.md` and update this page by hand, **in the same
commit**.

**Version**: [CONSTITUTION_VERSION] | **Ratified**: [RATIFICATION_DATE] | **Last Amended**: [LAST_AMENDED_DATE]
