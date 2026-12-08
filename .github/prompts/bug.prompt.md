---
mode: agent
description: "Investigate a bug reported on a customer site: find its snapp, triage (already fixed, the site's own code, or a Snap bug), reproduce on released and local Snap, then fix with a failing test and prove it"
---

Target: ${input:target:the bug report text, a Slack thread link or ticket, optionally --site <domain or siteId>}

Follow the steps, rules and report format in [`.claude/skills/snap-bug/SKILL.md`](../../.claude/skills/snap-bug/SKILL.md)
exactly, with **Target** in place of `$ARGUMENTS`. That file is shared by Claude Code and Copilot so both
assistants behave the same. It routes into `docs/skills/`, which is authoritative
([`docs/skills/README.md`](../../docs/skills/README.md)). Read the pages it links before acting, and never
answer from memory where a page exists.

Ground rules ([`docs/skills/CONSTITUTION.md`](../../docs/skills/CONSTITUTION.md)): copy the nearest existing
sibling; plan and show the file list before editing; one task at a time; no commit, push, PR or other
git/GitHub side effects unless explicitly asked.
