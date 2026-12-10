# Copilot instructions: Snap (Athos Commerce)

Open-source e-commerce search SDK. A TypeScript monorepo (Lerna + Nx + npm workspaces) of
`@athoscommerce/snap-*` packages: Preact 10, MobX 6, Emotion, Jest 29 + Testing Library, Cypress.
Integrators build directly on the public surface, so **interface stability matters more than elegance**.

## Review posture: read this first (applies to every PR review)

1. **Review the diff, not the file.** A finding must anchor to a line this PR added or changed. Code the
   PR did not touch is out of scope, unless the new code is wrong *because of* it; then comment on the
   new line and say what breaks.
2. **Every finding names the rule it breaks**: a Snap Constitution article (`docs/skills/CONSTITUTION.md`),
   a root `AGENTS.md` *Standards* item, or a path-scoped checklist in `.github/instructions/`. No rule,
   no comment.
3. **Few, correct, specific comments.** When unsure, say nothing or ask a clearly marked question.
   Do not restate what the diff does.
4. **Priority order**: correctness/regressions → public-interface breaks → silent touchpoint misses →
   missing or vacuous tests → types → docs → component rules.

### Always check on changed lines

- **Public surfaces** (exports, component props, config options, defaults, theme/lang keys, classnames,
  events, tracking methods). A released one renamed or removed without a compatible path is a breaking
  change. The PR description must list surfaces added, changed or removed, and whether any break. Prefer
  extending an existing mechanism over a parallel one, and an options object over a new positional parameter.
- **New `any`** in production code, a cast forcing a value the type rejects, a missing `import type`, or
  `@ts-ignore` / `eslint-disable` without a reason. Lint does **not** catch `any` (`no-explicit-any` is off).
- **Correctness**: truthiness checks on numbers (`0` is valid), DOM listeners outside `useEffect` or
  without cleanup, replacing a MobX observed object instead of setting its property, tracking ids not from
  `result.mappings.core`, swallowed or replaced errors, `console.*` instead of `this.log`, and the same bug
  left in a sibling controller (Search / Autocomplete / Recommendation).
- **Tests**: a bug fix without a test that fails without it; a new prop or option tested only for
  "renders/defined"; `it.only`, `.debug()`, `console.log`, `it.skip`, fixed waits; matchers without `()`.
- **Docs move with code**: a changed prop, option, default or behaviour without the matching component
  `readme.md`, story argTypes, package README or `docs/*.md` update; a story title or readme import
  changed without a regenerated `docs-sitemap.json`; a doc image outside root `images/` or linked by a
  root-relative `/images/...` path.
- **Scope**: unrelated changes, leftovers of removed things (types, `*Names` entries, lang keys, theme
  entries, story args), commented-out code, manual version bumps, imports from undeclared packages, or
  relative imports into another package's `src`.
- **Customer details** (site names, domains, siteIds, customer URLs or data) in code, tests, fixtures, docs
  or PR text. This repo is public; tests use `MockData` or synthetic data.

### Not findings: do not comment on these

- Pre-existing debt the PR did not add (`any`, `console.*`, legacy SearchSpring names, hardcoded colours
  in old components). The known list is in `docs/skills/reference/known-drift.md`.
- Formatting (Prettier owns it) and import order.
- "Extract a shared helper", "simplify", "DRY this up" with no rule behind it.
- `import { h } from 'preact'` looking unused (a convention in every component and test).
- In-file `jest.setTimeout(...)` (deliberate: `testTimeout` is global-only).
- `rendered.container.querySelector('.ss__…')` in tests (the house query style; classnames are public).
- `// @ts-ignore` / `as any` inside test files.
- Unused-looking `_`, `__`, `___` destructured names (the sanctioned discard pattern).

## Path-scoped checklists (applied automatically by file path)

| File | Applies to |
|---|---|
| `instructions/components.instructions.md` | `packages/snap-preact/components/**` |
| `instructions/templates.instructions.md` | `packages/snap-preact/src/**`, `packages/snap-preact/eslint/**` |
| `instructions/core-packages.instructions.md` | controller, client, store-mobx, url-manager, event-manager, tracker, logger, profiler, toolbox, platforms |
| `instructions/unit-tests.instructions.md` | `**/*.test.ts`, `**/*.test.tsx` |
| `instructions/e2e-tests.instructions.md` | Cypress specs and support files |
| `instructions/docs.instructions.md` | `docs/*.md`, READMEs, component readmes, stories |
| `instructions/build-config.instructions.md` | package manifests, lockfile, CI workflows, Jest/TS/Lerna/Nx config |
| `instructions/agentic.instructions.md` | `AGENTS.md`, `CLAUDE.md`, `docs/skills/**`, `.claude/**`, `.github/{instructions,prompts}/**`, `.specify/**`, `.mcp.json`, `.vscode/mcp.json` |

## When generating code (Copilot Chat / agent / cloud agent)

The rules live in the `AGENTS.md` hierarchy (`/AGENTS.md`, `packages/snap-preact/components/AGENTS.md`,
`packages/snap-preact/AGENTS.md`, `docs/AGENTS.md`). Recipes, touchpoints and test archetypes live in
`docs/skills/` (start at `docs/skills/README.md`). Copy the nearest sibling (`docs/skills/core/copy-from.yml`),
touch every file in `docs/skills/core/touchpoints.yml` (tests, readme, stories, lang files and sitemap
included), and verify with `npm run lint`, `npm run typecheck:tests` and `npm run test:core`. Preact, not
React: hooks come from `preact/hooks`. Use `npm ci`, never `npm install`.

Before any task or test, do the pre-flight in `docs/skills/setup/manual-steps.md` (Copilot can't read the
internal doc it links: say so and continue with the repo pages).

Prompts: `/contribute`, `/bug`, `/manual-test`, `/unit-tests`, `/docs-update`, `/self-review`, `/code-review`, `/setup`. Spec Kit: `/speckit-*`
(which route a change takes is `docs/skills/core/spec-driven.md`). **Do not run `/speckit-constitution`.**
Never commit, push, open or comment on PRs unless explicitly asked.
