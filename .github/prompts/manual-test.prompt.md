---
mode: agent
description: "Write a test plan with demo store, snapp mockup or live-site links for the current change and run it step by step in a visible browser (Playwright MCP), or hand over the plan when no browser is available"
---

Target: ${input:target:--changed, a PR number, or what to test (add --plan-only to skip the run)}

Follow the steps, rules and report format in [`.claude/skills/snap-manual-test/SKILL.md`](../../.claude/skills/snap-manual-test/SKILL.md)
exactly, with **Target** in place of `$ARGUMENTS`. That file is shared by Claude Code and Copilot so both
assistants behave the same. It routes into `docs/skills/`, which is authoritative
([`docs/skills/README.md`](../../docs/skills/README.md)). Read the pages it links before acting, and never
answer from memory where a page exists.

Ground rules ([`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md)): copy the nearest existing
sibling; plan and show the file list before editing; one task at a time; no commit, push, PR or other
git/GitHub side effects unless explicitly asked.
