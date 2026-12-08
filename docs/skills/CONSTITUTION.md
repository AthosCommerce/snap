# Snap Constitution

**The keystone.** Eleven articles that govern how code is written, reviewed and changed in the Snap
monorepo, binding humans and AI assistants alike. Cite an article as `Constitution §4`.

This file **names** the governing principles and says what wins when two collide. The **rule text**
for code lives in the `AGENTS.md` hierarchy, which predates this folder and stays authoritative:

| File | Owns |
|---|---|
| [`/AGENTS.md`](../../AGENTS.md) | Stack, commands, CI order, repo-wide **Standards** (interfaces, types, correctness, tests, leftovers, docs, dependencies), testing and gotchas |
| [`/packages/snap-preact/components/AGENTS.md`](../../packages/snap-preact/components/AGENTS.md) | Component anatomy, default styles, classnames, lang, a11y, readme/stories/tests |
| [`/packages/snap-preact/AGENTS.md`](../../packages/snap-preact/AGENTS.md) | How Snap Templates theming resolves: layers, treePath, selector priority, default layouts, the `eslint/` plugin |
| [`/docs/AGENTS.md`](../../docs/AGENTS.md) | Integrator-facing docs standards |

`docs/skills/` adds the **recipes and reference** those files do not carry: anatomy walkthroughs,
touchpoint lists, test archetypes, hook and package catalogues, setup and review procedures. When a
recipe here and an `AGENTS.md` rule disagree, **the `AGENTS.md` rule wins and the recipe is the bug**
(§11).

---

## §1 — Precedent governs

What the codebase already does outranks generic best practice and outranks what a library's docs
suggest. Before writing anything, find the nearest existing sibling: the component of the same tier,
the controller with the same lifecycle, the test of the same archetype. Copy its shape and adapt it.
[`core/copy-from.yml`](./core/copy-from.yml) names the reference for each kind of change.

If no precedent exists, say so explicitly and propose a shape. Do not present an invention as
the house pattern.

## §2 — Public interfaces are long-term commitments

Snap is open source and integrators build directly on its surface: exports, component props, config
options, theme and lang keys, classnames, events and tracking methods. Once released to
`develop`/`main` they are hard to take back. Internal code can be refactored later; interfaces
cannot. Rules: [`AGENTS.md` → *Public interfaces are long-term commitments*](../../AGENTS.md#public-interfaces-are-long-term-commitments).

A plan that adds, renames or removes a consumer-facing surface **says so in the plan and the PR
description**, and states whether it breaks a released surface.

## §3 — Extend the existing mechanism before adding a parallel one

Look for an option, prop, method, store field, hook or package that already covers the need and
extend it. A second path for the same job is a defect even when it works. Data lives in the layer
that owns it: plugin data stays out of core stores, and stores never mutate each other.
Rules: [`AGENTS.md` → *Public interfaces…*](../../AGENTS.md#public-interfaces-are-long-term-commitments).

## §4 — Types are precise

No new `any` in production code, no cast to force a value the type rejects, `import type` for type-only
imports, one home per type, and suppressions only with a reason when no typed fix exists. Lint does not
catch most of these (`no-explicit-any` is off).
Rules: [`AGENTS.md` → *Types*](../../AGENTS.md#types).

## §5 — A change is complete across its touchpoints, or it is not done

A new component, prop, config option, event, plugin or package touches more than one file: types,
registration in `themeComponents.ts` / `LibraryStore.ts`, lang files, theme entries, readme, stories,
tests, docs pages, the sitemap. Several of these omissions **fail silently**: the build passes and
an integrator finds the gap. The lists are in [`core/touchpoints.yml`](./core/touchpoints.yml).
**Tests and docs are touchpoints, not extras.**

## §6 — Tests prove behaviour

A bug fix comes with a test that fails without it. A new prop, option or feature gets tests of what it
does: event wiring, the rendered label, href or class, the request sent, the state stored. A test that
only proves something rendered doesn't count. Assert exact values, assert the "before" state, and
leave nothing behind (`it.only`, `debug()`, fixed waits).
Rules: [`AGENTS.md` → *Tests*](../../AGENTS.md#tests) · recipes: [`testing/`](./testing/README.md).

## §7 — Docs move with the code

When a prop, option, default or behaviour changes, every place that describes it changes in the same
PR: component `readme.md`, Storybook stories and argTypes, `docs/*.md`, package READMEs, code examples
and, when relevant, the sitemap.
Rules: [`AGENTS.md` → *Docs move with the code*](../../AGENTS.md#docs-move-with-the-code) ·
[`docs/AGENTS.md`](../AGENTS.md) · procedure: [`docs-updates/`](./docs-updates/README.md).

## §8 — Work is planned, incremental and confirmed

1. **Plan first.** Start every task and every test with the pre-flight in
   [`setup/manual-steps.md`](./setup/manual-steps.md). Before writing code, state the files you will touch
   and why: the touchpoint list for this change, plus the sibling you are copying (§1). Wait for a
   go-ahead on anything larger than a one-file fix.
2. **One concern per change.** Unrelated fixes, refactors and drive-by formatting go in their own PR.
3. **Implement incrementally**, one file or one task at a time, and report what changed. A go-ahead on a
   written run plan ([`core/run-plan.md`](./core/run-plan.md)), or "do all tasks", covers every step it
   lists: carry on without waiting between them, and stop at its stop conditions. Anything not on the
   list needs its own go-ahead.
4. **Verification decides, not confidence.** A change is done when the checks in
   [`core/verify.yml`](./core/verify.yml) pass, not when an assistant says it is.
5. **The developer owns git.** Assistants edit the working tree and say what changed. They do **not**
   commit, push, open, comment on or merge PRs, or trigger workflows unless the developer explicitly
   asks for that action in the current conversation. A commit message or PR body is welcome as text in
   the reply.

## §9 — Review reports defects, not taste

A finding names **the file, the changed line and the rule it breaks** (an article here, an
`AGENTS.md` standard, or a [`touchpoints.yml`](./core/touchpoints.yml) entry). Review covers the
diff, not the file. Code the change did not touch is out of scope, unless the new code is wrong
*because of* it. Then name the new line that breaks.

Not findings:

- "Extract this into a shared helper" on its own, or a request to simplify or DRY something up
  without a rule behind it.
- Pre-existing `any`, legacy SearchSpring naming, or other debt the diff did not add.
- Formatting that Prettier owns.
- `jest.setTimeout()` calls inside suites. They are deliberate, because `testTimeout` is global-only
  (see the `AGENTS.md` *Gotchas*).
- `h` imported but apparently unused in `.tsx`. It is the JSX pragma.

## §10 — Silence is cheaper than a wrong comment

When unsure whether something is a defect, say nothing, or ask a question that is clearly marked as
a question. A confident wrong finding costs more review time than a missed nit.

## §11 — Amendment and single source of truth

- **Rules live once.** Code standards live in the `AGENTS.md` files; recipes and reference live in
  `docs/skills/`. Everything else (`CLAUDE.md`, `.claude/skills/`, `.github/copilot-instructions.md`,
  `.github/instructions/`, `.github/prompts/`, `.specify/memory/constitution.md`) is a **router**: it
  points and must not restate. A router that disagrees with its source is the bug.
- **Changing a convention** means updating its source **and** every router that points at it, in the
  same PR. The map of routers is [`assistant-framework.md`](./assistant-framework.md) §3.
- **Changing this file** means updating [`.specify/memory/constitution.md`](../../.specify/memory/constitution.md)
  and its override template in the same commit.
- **Never run `/speckit-constitution`.** It regenerates the Spec Kit router from a template; see
  [`core/spec-driven.md`](./core/spec-driven.md#the-constitution-bridge).
