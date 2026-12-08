---
applyTo: "AGENTS.md,**/AGENTS.md,CLAUDE.md,docs/skills/**,.claude/**,.github/copilot-instructions.md,.github/instructions/**,.github/prompts/**,.specify/**,.mcp.json,.vscode/mcp.json"
---

# Assistant framework files: review checklist

From `docs/skills/CONSTITUTION.md` §11 and `docs/skills/assistant-framework.md`.

## Valid findings
- **A rule restated in a router.** Rules live once: code standards in the `AGENTS.md` files, recipes in `docs/skills/`. `CLAUDE.md`, `.claude/skills/snap-*`, `.github/prompts/*` and `.specify/memory/constitution.md` point; they don't restate. The `.github/instructions/*` review checklists are the one sanctioned condensation, and each must cite its source.
- **A convention changed in one place only.** Changing a rule means updating its source and every router and checklist that carries it, in the same PR (e.g. an `AGENTS.md` standard + the matching `.github/instructions/*` checklist + the `docs/skills/` leaf).
- **`docs/skills/CONSTITUTION.md` and `.specify/memory/constitution.md` (+ `.specify/templates/overrides/constitution-template.md`) changed in different commits**, or only one of them changed.
- **Hand edits to generated Spec Kit files**: `.claude/skills/speckit-*`, `.github/skills/speckit-*`, `.specify/scripts/**`, versioned `.specify/templates/*.md`. Repo wording belongs in `.specify/templates/overrides/`.
- `.specify/feature.json` or `extensions/*/local-config.yml` committed (machine-local state).
- `.specify/scripts/bash/*.sh` losing the executable bit.
- A new skill or prompt not registered in `docs/skills/assistant-framework.md` (command tables).
- A skill `description` that summarises contents instead of describing the task in a developer's words (it is the trigger).
- Instructions that allow an assistant to commit, push, open, comment on or merge PRs without an explicit request (Constitution §8).
- A `docs/skills/` page registered in `docs/documents.js`. These pages are repo-internal.
- A file path or command in these docs that doesn't exist in the repo.
- A link to an internal (Athos-only) doc anywhere but `docs/skills/setup/manual-steps.md`, a share key (`?sk=`) in that link, or internal-only details (access lists, internal channels, account names, credentials) copied into the repo.
- A `.claude/skills/snap-*` command without the pre-flight step (`setup/manual-steps.md`), or a multi-step state-changing flow that doesn't use the run plan's single go-ahead and stop conditions (`core/run-plan.md`).
