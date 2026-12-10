@AGENTS.md

## Claude Code

`AGENTS.md` (imported above) holds the rules; [`docs/skills/`](docs/skills/README.md) holds the how-to
guides. Start with [`docs/skills/contributing.md`](docs/skills/contributing.md) for the end-to-end flow,
and see [`docs/skills/assistant-framework.md`](docs/skills/assistant-framework.md) for every command.

- Commands: `/snap-contribute`, `/snap-bug`, `/snap-manual-test`, `/snap-unit-tests`, `/snap-docs-update`, `/snap-self-review`,
  `/snap-code-review`, `/snap-setup`, plus Spec Kit's `/speckit-*`.
- Read the nested `AGENTS.md` for the area you touch (`packages/snap-preact/components/`,
  `packages/snap-preact/`, `docs/`).
- **Before every task and every test**, do the pre-flight in
  [`docs/skills/setup/manual-steps.md`](docs/skills/setup/manual-steps.md): read the internal process doc
  it links with the Claude Docs connector, or say in one line that it can't be read.
- Plan and show the file list before editing. A task that spans a snapp, installs or browser checks gets
  one go-ahead on a written run plan, then runs to the end ([`docs/skills/core/run-plan.md`](docs/skills/core/run-plan.md)).
- No commit, push or PR unless explicitly asked.
