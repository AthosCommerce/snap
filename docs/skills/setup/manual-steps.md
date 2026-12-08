# Pre-flight: the internal process doc, and the steps only you can do

Read this before **every** task and every test, whether a person or an assistant does the work. Every
`/snap-*` command and every `/speckit-*` command starts here (step 0).

## 1. The internal process doc (Athos employees only)

**[Snap Contributor Onboarding](https://claude.ai/artifact/987HJ735p7vorW1XJiAosC)** (internal, Athos
claude.ai sign-in required) is the team's process for making a change, checking it locally, checking
it on a real site, and the access each step needs. It covers what this public repo can't hold: org
access, test accounts, internal tools and the verified one-time setup for live-site checks.

This is the **only** internal link in `docs/skills/`. Don't add a share link (`?sk=…`) to it, and don't
copy internal-only details (access lists, internal channels, account names, credentials) from it into
this repo ([`assistant-framework.md` §6](../assistant-framework.md#6-adding-or-changing-something)).

**Who it's for.** Athos employees follow it. Outside contributors can't open it and don't need to:
the repo pages cover every step that doesn't need internal access.

**What wins.** Code rules stay with the `AGENTS.md` files and [`CONSTITUTION.md`](../CONSTITUTION.md).
For process (environments, snapps, the Snapfu extension, live-site checks, access), follow the internal
doc. When it and a repo page disagree on a step, follow the internal doc, report the difference, and
fix the repo page in its own change.

### How an assistant uses it

1. **Read it before acting.** In Claude Code, read it with the Claude Docs connector (`read` on the
   link above). Read the section that matches the task: setup, the change, the clean-up before a
   snapp, the real-site check, Spec Kit, or access.
2. **Can't read it?** That happens when the connector isn't connected, you aren't signed in, or the
   assistant has none (Copilot). Say so in one line, then continue with the repo pages. Never guess what
   the doc says.
3. **Don't copy it into the repo.** Use it to decide what to do. Quote it in chat when it helps, but
   never in files, commits or PR text.

## 2. Steps only you can do

An assistant can run every command in the repo pages after your go-ahead, including cloning a snapp,
installing, building, starting dev servers, installing the Playwright browser and driving it. These
it can't do. It lists the ones a task needs **before** asking for the go-ahead (see
[`core/run-plan.md`](../core/run-plan.md)), so you can do them all at once.

| Step | When it's needed | Why the assistant can't | Where |
|---|---|---|---|
| Get access: GitHub orgs and teams, test accounts, internal tools | before your first change | requests go through people | internal doc, *Access* |
| An SSH key on GitHub, and `gh auth login` | before cloning or reading snapps with `gh` | it's your identity | internal doc, *Make a change* · [`README.md` §1](./README.md#1-prerequisites) |
| Load the Snapfu extension into **your** Chrome (**Load unpacked** → its `release` folder) | before you check a live site yourself | needs clicks in `chrome://extensions` | [`contributing.md` §1](../contributing.md#1-set-up-once) |
| `snapfu login` | before `snapfu init` creates a snapp repo, or `snapfu secrets` | GitHub sign-in in a browser | [`contributing.md` §0](../contributing.md#0-the-ecosystem-what-lives-where) |
| Approve the `playwright` server the first time Claude Code asks | before any browser test | approval is yours | [`testing/manual.md` §3](../testing/manual.md#3-how-claude-runs-a-plan) |
| **Restart Claude Code** after the live-check browser override is added | once, during the live-check setup | it can't restart itself | [`testing/manual.md` §4](../testing/manual.md#4-live-storefront-checks) |
| Connect claude.ai connectors (Claude Docs, Slack) | to read this doc or a Slack bug thread | authorisation is yours | claude.ai connector settings |
| Accept the self-signed certificate in **your** Chrome (`https://localhost:2222`, `https://localhost:3333/bundle.js`) | the first time you open them yourself | it's your browser; the assistant's browser accepts it already | [`README.md` §2](./README.md#2-install-build-run) |
| Commit, push, open the PR, post a reply to a reporter | at the end | the developer owns git and outward messages (Constitution §8) | [`contributing.md` §7](../contributing.md#7-self-review-and-raise-the-pr) |

Anything that needs a password, a token or a one-time code is yours too. An assistant never asks you to
paste one.
