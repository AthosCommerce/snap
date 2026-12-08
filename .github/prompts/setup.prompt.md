---
mode: agent
description: "Set up, verify or repair the Snap dev environment, link a snapp under packages/snapps/, or set up snapfu and the live-check browser"
---

Target: ${input:target:snapp name or git URL, or leave empty for the monorepo only}

Follow the steps, rules and report format in [`.claude/skills/snap-setup/SKILL.md`](../../.claude/skills/snap-setup/SKILL.md)
exactly, with **Target** in place of `$ARGUMENTS`. That file is shared by Claude Code and Copilot so both
assistants behave the same. It routes into `docs/skills/`, which is authoritative
([`docs/skills/README.md`](../../docs/skills/README.md)). Read the pages it links before acting, and never
answer from memory where a page exists.

Ground rules ([`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md)): copy the nearest existing
sibling; plan and show the file list before editing; one task at a time; no commit, push, PR or other
git/GitHub side effects unless explicitly asked.
