---
mode: agent
description: "Review a Snap pull request, branch or diff range for defects against the repo's rules"
---

Target: ${input:target:PR number, branch or diff range}

Follow the steps, rules and report format in [`.claude/skills/snap-code-review/SKILL.md`](../../.claude/skills/snap-code-review/SKILL.md)
exactly, with **Target** in place of `$ARGUMENTS`. That file is shared by Claude Code and Copilot so both
assistants behave the same. It routes into `docs/skills/`, which is authoritative
([`docs/skills/README.md`](../../docs/skills/README.md)). Read the pages it links before acting, and never
answer from memory where a page exists.

Ground rules ([`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md)): copy the nearest existing
sibling; plan and show the file list before editing; one task at a time; no commit, push, PR or other
git/GitHub side effects unless explicitly asked.
