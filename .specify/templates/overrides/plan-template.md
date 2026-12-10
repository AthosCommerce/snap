# Implementation Plan: [FEATURE]

**Branch**: `[feat|fix]/[short-name]` from `develop` | **Date**: [DATE] | **Spec**: [link]

**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: Filled in by `/speckit-plan`. This is the **Snap override** of the stock Spec Kit template.
It routes into [`docs/skills/`](../../docs/skills/README.md), which is authoritative. Per Constitution
§11 it points and does not restate. Open the sources; don't plan from this page.

## Summary

[Primary requirement + technical approach, from the spec and research]

**Reference being copied**: [file or folder, or state that no precedent exists and propose a shape]

This is the highest-value line in the plan (§1). Pick it from
[`core/copy-from.yml`](../../docs/skills/core/copy-from.yml).

## Technical Context

The stack is fixed and documented in [`AGENTS.md`](../../AGENTS.md) (Preact, MobX, Emotion, Jest,
Lerna/Nx). Don't re-derive it. Record only what this feature decides:

**Packages touched**: [e.g. `snap-preact` components · `snap-controller` · `snap-store-mobx` ·
`snap-client` · …] (see [`architecture/README.md`](../../docs/skills/architecture/README.md))

**Kind of change**: [component / prop / lang key / theme · hook · controller or store field · config
option · event · tracking · plugin · client endpoint · toolbox util · new package]. This picks the
checklist in [`core/touchpoints.yml`](../../docs/skills/core/touchpoints.yml).

**Snap Templates impact**: [none / templates config, theme overrides, lint plugin, `packages/snap-preact/src`]

**Outside the fixed stack**: [a new dependency or runtime capability, or `none`. Anything but `none`
⇒ a Complexity Tracking row.]

## Public surface

Every public interface is a long-term commitment ([`AGENTS.md`](../../AGENTS.md#public-interfaces-are-long-term-commitments), §2).
List each one this feature **adds, changes or removes**:

| Surface (prop, config key, event, export, class name, lang key, URL param…) | Added / Changed / Removed | Breaking? | Snapp patch step needed? |
|---|---|---|---|
| | | | |

A breaking change or a removal needs explicit sign-off before Phase 0, and a note for the generated
snapfu-library patch ([`contributing.md` §0](../../docs/skills/contributing.md#how-a-change-gets-from-your-branch-to-a-live-site)).

## Constitution Check

*GATE: must pass before Phase 0 research. Re-check after Phase 1 design.*

**The sources below are the gate. This table says where to look, not what the rules are**: read them.

| Open | For |
|---|---|
| [`CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md) | the 11 articles, and which wins when two collide |
| [`AGENTS.md` Standards](../../AGENTS.md#standards) and the nested `AGENTS.md` for each area touched | the rules PRs are reviewed against |
| [`core/touchpoints.yml`](../../docs/skills/core/touchpoints.yml) → the area checklist | every file this kind of change must touch (tests, readme, stories, docs, sitemap) |
| [`testing/checklist.yml`](../../docs/skills/testing/checklist.yml) | what "tested" means for each archetype |
| [`docs-updates/README.md`](../../docs/skills/docs-updates/README.md) | which docs move with this code |
| [`reference/known-drift.md`](../../docs/skills/reference/known-drift.md) | places where `AGENTS.md` and the code disagree |

Record the outcome per source, not per rule:

| Source | Pass / Fail / N-A | Evidence or the gap |
|---|---|---|
| | | |

- **A gate you can't tick is a Complexity Tracking row, not a blank.** Silence reads as a pass.
- **Cite what you checked against** (`§6`, `AGENTS.md#tests`) so a reviewer can re-run the check.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # this file (/speckit-plan)
├── research.md          # Phase 0 (/speckit-plan)
├── data-model.md        # Phase 1, only if stores/config shapes change
├── quickstart.md        # Phase 1: how to see it (Storybook story, demo page, snapp)
├── contracts/           # Phase 1, only for public surface (props/config/events types)
└── tasks.md             # Phase 2 (/speckit-tasks, not /speckit-plan)
```

### Source Code (repository root)

Don't invent a layout. List the exact files, derived from the reference above and the touchpoints
checklist:

```text
packages/[package]/src/...           # implementation
packages/[package]/src/...test.ts(x) # unit tests beside the code
packages/[package]/.../README.md     # package/component docs
docs/... + docs-sitemap.json         # integrator docs, if user-facing
```

**Structure Decision**: [the file list, and the sibling each file copies]

## Verification

Gates from [`core/verify.yml`](../../docs/skills/core/verify.yml): `npm run lint && npm run typecheck:tests &&
npm run test:core`, plus its conditional checks. How a person will see it
([`contributing.md` §4–5](../../docs/skills/contributing.md#4-check-it-locally)): [Storybook story ·
demo store + page · real site via a snapp].

## Complexity Tracking

> Fill only when the Constitution Check or Public surface has an item that needs justifying.

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| | | |
