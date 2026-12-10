---
name: snap-conventions
description: Snap monorepo conventions — the Constitution, the AGENTS.md standards and the rules lint cannot catch (public-interface commitments, no new any, touchpoints, tests and docs move with code, developer owns git). Load before planning or writing any change in this repo, before any other snap-* skill, and whenever unsure which pattern, sibling or route (direct / tinyspec / bug / spec) applies.
---

# Snap conventions

Router into [`docs/skills/`](../../../docs/skills/README.md) and the `AGENTS.md` hierarchy, which are
authoritative. Per Constitution §11 this file points; it does not restate.

## Read in this order

| # | File | Why |
|---|---|---|
| 0 | [`setup/manual-steps.md`](../../../docs/skills/setup/manual-steps.md) | pre-flight before every task and test: the internal process doc (Athos employees), and the steps only the developer can do |
| 1 | [`docs/skills/CONSTITUTION.md`](../../../docs/skills/CONSTITUTION.md) | the 11 articles and what wins when rules collide |
| 2 | [`/AGENTS.md` → Standards](../../../AGENTS.md#standards) | the rule text: interfaces, types, correctness, tests, leftovers, docs, imports |
| 3 | [`core/copy-from.yml`](../../../docs/skills/core/copy-from.yml) | the sibling to copy (§1) |
| 4 | [`core/touchpoints.yml`](../../../docs/skills/core/touchpoints.yml) | every file the change must touch (§5) |
| 5 | [`core/spec-driven.md`](../../../docs/skills/core/spec-driven.md) | which route the change takes |
| 6 | [`core/verify.yml`](../../../docs/skills/core/verify.yml) | the commands that decide "done" |

## Then hand off

| Task | Skill |
|---|---|
| A component, prop, lang key, theme or hook | `snap-component` |
| Controllers, stores, client, URL manager, events, tracking, plugins, `Snap` / `SnapTemplates` | `snap-core` |
| Tests | `/snap-unit-tests` |
| Docs for a change | `/snap-docs-update` |
| Before a PR | `/snap-self-review` |
| Someone else's PR | `/snap-code-review` |
| Environment or snapp setup | `/snap-setup` |

## Working agreement (§8)

State the file list and the sibling you are copying before writing code, and wait for a go-ahead on
anything bigger than a one-file fix. Implement one file at a time. Run the `verify.yml` gates. **Don't
commit, push, open or comment on PRs** unless the developer explicitly asks for that action in this
conversation.
