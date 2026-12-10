---
mode: agent
description: "Walk one Snap change end to end: plan, branch, implement, check in Storybook, the demo store or a real site, clean up, self-review, commit message and PR text"
---

Target: ${input:target:what you are changing}

Follow the steps, rules and report format in [`.claude/skills/snap-contribute/SKILL.md`](../../.claude/skills/snap-contribute/SKILL.md)
exactly, with **Target** in place of `$ARGUMENTS`. That file is shared by Claude Code and Copilot so both
assistants behave the same. It routes into `docs/skills/`, which is authoritative
([`docs/skills/README.md`](../../docs/skills/README.md)). Read the pages it links before acting, and never
answer from memory where a page exists.

Ground rules ([`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md)): copy the nearest existing
sibling; plan and show the file list before editing; one task at a time; no commit, push, PR or other
git/GitHub side effects unless explicitly asked.
