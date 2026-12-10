# Assistant framework: every agentic file, who reads it, how to use it

How Claude Code, GitHub Copilot (chat, agent and code review) and Spec Kit are wired into this repo.
Read it to learn the commands, or before you add or change a rule, guide or command.

## 1. The design: one source, many routers

```
                rules (what)                        how-to (recipes, checklists)
        AGENTS.md + nested AGENTS.md  ◀── wins ──  docs/skills/**  (CONSTITUTION.md is the keystone)
                    ▲                                         ▲
     ┌──────────────┼─────────────────┬───────────────────────┼──────────────────────┐
  CLAUDE.md   .claude/skills/snap-*   .github/copilot-instructions.md   .specify/memory/constitution.md
  (@AGENTS.md) (Claude commands)       .github/instructions/*            .specify/templates/overrides/*
                    ▲                  .github/prompts/* (Copilot commands → the same SKILL.md files)
                    └──────── shared step lists ───────┘
```

- **Sources of truth**: the `AGENTS.md` files (rules) and `docs/skills/` (how). Nothing else holds a rule.
- **Routers** point into the sources and add only what their tool needs (frontmatter, step order,
  input). Constitution §11: a router that starts restating a rule is a bug.
- **One step list per command.** A Copilot prompt file says "follow `.claude/skills/<name>/SKILL.md`",
  so a command behaves the same in both assistants and is edited in one place.
- **Every command starts with the pre-flight** ([`setup/manual-steps.md`](./setup/manual-steps.md)): Athos
  employees' assistants read the internal process doc before any task or test. Commands that change local
  state across many steps (a snapp, installs, a browser check) ask for one go-ahead on a written run plan,
  then run to the end ([`core/run-plan.md`](./core/run-plan.md)).

## 2. Commands

| Job | Claude Code | Copilot chat (prompt file) | Argument |
|---|---|---|---|
| A change end to end: plan → branch → implement → check → clean up → self-review → PR text | `/snap-contribute` | `/contribute` | what you're changing |
| Set up or repair the environment, link a snapp | `/snap-setup` | `/setup` | snapp name or git URL (optional) |
| Test plan with demo store, snapp mockup or live-site links, run step by step in a visible browser | `/snap-manual-test` | `/manual-test` | `--changed`, PR number or what to test; `--plan-only` |
| Generate or update unit tests | `/snap-unit-tests` | `/unit-tests` | file, folder or `--changed` |
| Update docs affected by a change | `/snap-docs-update` | `/docs-update` | `--base <ref>`, path (optional) |
| Self-review before a PR | `/snap-self-review` | `/self-review` | `--base <ref>` (default `develop`) |
| Review a PR, branch or diff | `/snap-code-review` | `/code-review` | PR number, branch or range |
| Spec-driven work (route chosen in [`core/spec-driven.md`](./core/spec-driven.md)) | `/speckit-specify` → `-clarify` → `-plan` → `-tasks` → `-implement` (plus `-analyze`, `-checklist`, `-converge`) | same names | the feature |
| Small change, lightweight spec | `/speckit-tinyspec-classify`, `-tinyspec`, `-clarify`, `-implement` | same | the task |
| Bug reported on a customer site: find its snapp, triage, then after one go-ahead clone it, reproduce on released and local Snap, fix with a failing test, prove it in the browser and clean up | `/snap-bug` | `/bug` | the report, a Slack link or a ticket; `--site` |
| Bug triage | `/speckit-bug-assess` → `-fix` → `-test` | same | the bug |
| Environment check, no assistant | `npm run doctor` (`-- --snapp <name>`, `-- --json`) | | |

Claude Code also loads three **knowledge skills** on its own when the task matches them:
`snap-conventions`, `snap-component` and `snap-core`. Copilot gets the same knowledge from the
path-scoped instruction files.

All commands plan before editing, work one task at a time and **never commit, push, open a PR or
create issues unless you explicitly ask** (Constitution §8).

## 3. Every agentic file

| File | Read by | When it loads | Role |
|---|---|---|---|
| `AGENTS.md`, `packages/snap-preact/AGENTS.md`, `packages/snap-preact/components/AGENTS.md`, `docs/AGENTS.md` | Claude Code (via `CLAUDE.md`), Copilot chat/agent/review, most other agents | always (root); when working in that folder (nested) | **the rules** |
| `CLAUDE.md` | Claude Code | every session | `@AGENTS.md` import + pointers. Claude reads `AGENTS.md` directly only when there's no `CLAUDE.md`, so the import avoids a double read |
| `docs/skills/**` | people, all assistants | on demand, through the routers | **the how**: recipes, touchpoints, checklists, procedures ([`README.md`](./README.md) / [`index.yml`](./index.yml)) |
| `docs/skills/CONSTITUTION.md` | all assistants, Spec Kit | before any plan or review | the 11 articles that govern applying and reviewing the rules |
| `docs/skills/setup/manual-steps.md` | every command, Spec Kit, people | step 0 of every task and test | the pre-flight: the **only** link to the internal process doc (Athos employees), and the steps only the developer can do |
| `docs/skills/core/run-plan.md` | `/snap-bug`, `/snap-contribute`, `/snap-manual-test` | when a task spans a snapp, installs or browser targets | one go-ahead on a written plan, then every phase, with stop conditions |
| `.claude/skills/snap-*/SKILL.md` | Claude Code (and Copilot, through the prompt files) | `/name`, or automatically when the description matches | command and knowledge routers |
| `.claude/launch.json` | Claude Code preview | on preview | the two Storybook servers |
| `.github/copilot-instructions.md` | Copilot chat, agent and **code review** | every request | review posture, always-check list, not-findings, path table |
| `.github/instructions/*.instructions.md` | Copilot chat, agent and code review | when a file matches its `applyTo` | path-scoped rules: components, templates, core packages, unit tests, e2e, docs, build config, agentic files |
| `.github/prompts/*.prompt.md` | Copilot chat | `/name` in chat | Copilot commands → the matching `SKILL.md` |
| `.github/skills/speckit-*`, `.claude/skills/speckit-*` | Copilot, Claude Code | `/speckit-*` | **generated** by Spec Kit; don't edit |
| `.specify/memory/constitution.md` | Spec Kit commands | every `/speckit-*` | router into `CONSTITUTION.md`, plus execution limits |
| `.specify/templates/overrides/{constitution,plan,tasks}-template.md` | Spec Kit | `/speckit-constitution`, `-plan`, `-tasks` | Snap versions of the stock templates. Links are written relative to `specs/<feature>/`, where the output lands |
| `.specify/extensions/{bug,tinyspec}`, `.specify/extensions.yml` | Spec Kit | `/speckit-bug-*`, `/speckit-tinyspec-*` | installed extensions. The tinyspec `before_specify` auto-hook is **disabled**: the route is picked in `core/spec-driven.md` |
| `.specify/templates/*.md` (non-override), `.specify/scripts/**`, `.specify/integrations/**` | Spec Kit | internally | **generated**; don't edit |
| `.mcp.json` · `.vscode/mcp.json` | Claude Code · Copilot agent mode (VS Code) | first use asks you to approve the server | Playwright MCP (`@playwright/mcp@0.0.86`, visible Chrome, accepts the demo's self-signed certificate). Output goes to `.playwright-mcp/` (gitignored). See [`testing/manual.md` §3](./testing/manual.md#3-how-claude-runs-a-plan). For live-site checks, each developer adds a personal local override (Playwright's Chromium with Snapfu loaded; [§4](./testing/manual.md#4-live-storefront-checks)) |
| `scripts/snap-doctor.mjs` (`npm run doctor`) | people, `snap-setup`, `snap-contribute` | on demand | read-only environment and snapp-link check; each failure carries its fix |

## 4. Copilot code review specifics

- Copilot reads `copilot-instructions.md`, the matching `.github/instructions/*` and `AGENTS.md` **from the
  PR's head branch**. A PR that changes these files is reviewed with its own version of them.
- `applyTo` takes comma-separated globs. Keep one glob per pattern: brace expansion isn't documented.
- There's no documented size limit, and following links isn't documented, so the Copilot files are a
  **sanctioned condensation**: they restate the review-relevant rules from `AGENTS.md` and
  `CONSTITUTION.md` §9–10 in short form. Changing one of those rules means updating
  `copilot-instructions.md` and the matching instruction file **in the same PR**.
- `excludeAgent: "code-review"` (or `"cloud-agent"`) in an instruction file's frontmatter hides it from that agent.

## 5. Spec Kit maintenance

Spec Kit (`specify` CLI 1.4.9) is installed for both Claude Code and Copilot, with Copilot as the
default integration. To upgrade:

```sh
specify self upgrade                               # the CLI itself (uv tool install)
specify integration upgrade copilot --force        # Copilot skills + shared .specify/scripts and templates
specify integration upgrade claude --force         # Claude skills
yes | specify extension update                     # catalog extensions (bug); tinyspec is local, see core/spec-driven.md
specify workflow update speckit                    # the Full SDD Cycle workflow
```

`--force` only replaces files the manifests record as unmodified-from-upstream and as owned by Spec
Kit; it does not touch `.specify/templates/overrides/` or `.specify/memory/`. Without it, the shared
scripts and templates are skipped. Then:

- `ls .claude/skills .github/skills | grep speckit-` - every extension's skills must exist under
  **both** folders. Updating an extension re-renders it for the default integration only and can
  delete Claude's copies; restore them with
  `specify integration use claude && yes | specify extension add <id> --force && specify integration use copilot`.
- `git diff .specify/templates/overrides .specify/memory` is empty, and `grep -rn "LOCAL PATCH"
  .claude/skills .github/skills` still lists the tinyspec patches.
- `git diff --summary` shows no mode change on `.specify/scripts/bash/*.sh`.
- `specify integration status` reports `error unsafe-multi-install` because the Copilot integration is
  not declared multi-install safe. That is expected with two integrations installed and doesn't block
  upgrades; "Modified managed files" and "Missing managed files" must be `0`.

The CLI writes catalog caches (`.specify/**/.cache/`) and a lock file, which are gitignored.
Extensions installed: `bug` and `tinyspec`. The tinyspec community catalog is discovery-only, so install
from a local zip with `--from`.

## 6. Adding or changing something

| To… | Do this in one PR |
|---|---|
| change a rule | edit the `AGENTS.md` that owns it → update `copilot-instructions.md` / the matching `.github/instructions/*` if it's review-relevant → update any `docs/skills` leaf that quotes it |
| add a how-to | add the leaf under `docs/skills/<area>/` → link it from [`README.md`](./README.md) and [`index.yml`](./index.yml) |
| add a command | `.claude/skills/snap-<name>/SKILL.md` (frontmatter `name`, `description`, `argument-hint`; body routes into `docs/skills`, uses `$ARGUMENTS`, includes the "never commit unless asked" line) → `.github/prompts/<name>.prompt.md` pointing at it → add a row to §2 here and the prompts line in `copilot-instructions.md` |
| add a path-scoped Copilot rule | `.github/instructions/<area>.instructions.md` with `applyTo` → a row in the path table in `copilot-instructions.md` |
| record docs that contradict code | [`reference/known-drift.md`](./reference/known-drift.md) |

Keep `docs/skills` free of internal-only details (credentials, internal channels, private links): this
repo is public. The one exception is the internal process doc's link, which lives only in
[`setup/manual-steps.md`](./setup/manual-steps.md), without a share key (`?sk=`), and is labelled as
needing an Athos sign-in. Other pages point at that page, not at the link.
