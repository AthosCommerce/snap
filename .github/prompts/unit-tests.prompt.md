---
mode: agent
description: "Generate or update Jest unit tests for Snap code, following the repo's test archetypes"
---

Target: ${input:target:file or folder, or --changed}

Follow the steps, rules and report format in [`.claude/skills/snap-unit-tests/SKILL.md`](../../.claude/skills/snap-unit-tests/SKILL.md)
exactly, with **Target** in place of `$ARGUMENTS`. That file is shared by Claude Code and Copilot so both
assistants behave the same. It routes into `docs/skills/`, which is authoritative
([`docs/skills/README.md`](../../docs/skills/README.md)). Read the pages it links before acting, and never
answer from memory where a page exists.

Ground rules ([`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md)): copy the nearest existing
sibling; plan and show the file list before editing; one task at a time; no commit, push, PR or other
git/GitHub side effects unless explicitly asked.
