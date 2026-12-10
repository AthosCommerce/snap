---
name: speckit-tinyspec-implement
description: Implement a small change directly from its tinyspec file
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Quratulain-bilal
  source: tinyspec:commands/speckit.tinyspec.implement.md
  version: 1.0.0
user-invocable: true
disable-model-invocation: false
---

<!-- LOCAL PATCH: command references use __SPECKIT_COMMAND_*__ placeholders so they render as the installed names, and large tasks run specify before clarify. Implement stops for a go-ahead before editing, works one file at a time and appends a Verification section. Upstream: Quratulain-bilal/spec-kit-tinyspec@be3628ec. See docs/skills/core/spec-driven.md, Small changes. -->

# TinySpec Implement

Implement a small change by following the plan and tasks in its tinyspec file. Works like `/speckit-implement` but optimized for single-file specs — reads one document, executes the tasks, and marks them complete.

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty). The user may specify which tinyspec to implement (e.g., "logout-button") or a path to the tinyspec file.

## Prerequisites

1. Verify a spec-kit project exists by checking for `.specify/` directory
2. Verify git is available and the project is a git repository
3. Locate the tinyspec file:
   - If user specifies a name, look for `specs/tiny/{name}.md`
   - If no input, look for the most recently created tinyspec in `specs/tiny/`
   - If no tinyspec files exist, suggest running `/speckit-tinyspec-tinyspec` first

## Outline

1. **Read the tinyspec**: Parse the tinyspec file to extract:
   - **Context files**: Files listed in the Context table
   - **Requirements**: The numbered requirements list
   - **Plan**: The ordered implementation steps
   - **Tasks**: The checkbox task list
   - **Done When**: The completion criteria

2. **Read context files**: Load all files listed in the Context table to understand:
   - Current code structure and patterns
   - Existing imports and dependencies
   - Test patterns and conventions

3. **Confirm before editing**: Show the files you will change, in task order, and **wait for the user's go-ahead**. Do not edit any file before it.

4. **Execute tasks, one file at a time**: Work through the task list in order:
   - For each task, follow the corresponding plan step
   - Implement the change in the identified file
   - Follow existing code patterns and conventions from context files
   - Mark each task as `[x]` in the tinyspec file after completion
   - Report what changed in that file, then **stop and wait for the user to confirm** before starting the next task

5. **Run verification**: After all tasks are complete:
   - Check that all "Done When" criteria are met
   - Run the project's verification commands (in this repo, `before_pr` in `docs/skills/core/verify.yml`, plus any conditional checks that apply)

6. **Update tinyspec**: Mark the tinyspec as complete:
   - Append a `## Verification` section listing each command that was run and its result (pass/fail, with the failure output if any)
   - Change `**Status**: draft` to `**Status**: done` only if every verification command passed
   - All task checkboxes should be `[x]`
   - All "Done When" checkboxes should be `[x]`

7. **Report**:

   ```markdown
   # TinySpec Complete: {Title}

   | Field | Value |
   |-------|-------|
   | **Tasks completed** | {N}/{N} |
   | **Files modified** | {list} |
   | **Tests** | ✅ Pass / ❌ Fail |

   ## Changes Made
   1. {What was changed in file 1}
   2. {What was changed in file 2}

   ## Next Steps
   - Review changes with `git diff`
   - Commit when satisfied
   ```

## Rules

- **Follow the spec** — implement exactly what the tinyspec describes, no more
- **Go-ahead first** — show the file list and wait for confirmation before the first edit
- **One task at a time** — complete each task, report it, and wait for confirmation before the next
- **Update the tinyspec** — mark tasks as done in the file as you complete them
- **Respect existing patterns** — match the code style of context files
- **Stop on ambiguity** — if a task is unclear, ask the user rather than guessing
- **No scope creep** — if implementation reveals the task is larger than expected, stop and suggest upgrading to full SDD