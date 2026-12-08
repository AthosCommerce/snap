# Reviewing someone else's change

How to review a PR or diff in Snap, by hand or with an assistant (`/snap-code-review` in Claude Code;
Copilot code review applies `.github/copilot-instructions.md` and the path-scoped
`.github/instructions/` automatically). Your **own** branch is [`self-review.md`](./self-review.md).

Governing articles: [Constitution §9 and §10](./CONSTITUTION.md#9--review-reports-defects-not-taste).

## Getting the diff

```bash
gh pr diff <number>                 # or
git diff origin/develop...<branch>
```

Read the PR description first: it must list interface changes (Constitution §2). Then read the whole
diff, and each changed file for context only.

## What to check, in priority order

1. **Correctness and regressions.** A wrong condition, `0` treated as falsy, a listener without
   cleanup, a replaced MobX object, a swallowed error, the same bug left in a sibling controller
   ([`AGENTS.md` → *Correctness*](../../AGENTS.md#correctness)).
2. **Public interface.** An unlisted new surface, a breaking rename or removal of a released prop,
   classname, option, lang key or export without a compatible path, an inconsistent name, a positional
   parameter where an options object belongs ([*Public interfaces*](../../AGENTS.md#public-interfaces-are-long-term-commitments)).
3. **Completeness.** Touchpoints missed, especially the silent ones
   ([`core/touchpoints.yml`](./core/touchpoints.yml), [`self-review.md` §3](./self-review.md#3-completeness-did-you-touch-every-touchpoint)).
4. **Tests.** Missing behaviour tests, a regression test that would pass without the fix,
   assertions that never run, fixed waits ([`testing/checklist.yml`](./testing/checklist.yml) `valid_findings`).
5. **Types.** A new `any`, a forcing cast, a suppression without a reason ([*Types*](../../AGENTS.md#types)).
6. **Docs.** A prop, option or behaviour change without the matching readme, story or docs update; an
   invalid example ([`docs-updates/README.md`](./docs-updates/README.md)).
7. **Component rules.** [`components/AGENTS.md`](../../packages/snap-preact/components/AGENTS.md) on
   the changed component code.

## Writing a finding

```
packages/snap-preact/components/src/components/Molecules/Foo/Foo.tsx:42
Hardcoded "Clear all" in markup. User-facing text must go through the component's lang prop
(components/AGENTS.md → Text and lang). Suggest a `clear` key in FooLang with an English default.
```

- **Anchor to a line the PR added or changed.** Untouched code is out of scope unless the new code is
  wrong *because of* it; then name the new line.
- **Name the rule.** "I would do it differently" is not a finding.
- Mark questions as questions. Prefer a few correct comments over many speculative ones (§10).

## Not findings

See [Constitution §9](./CONSTITUTION.md#9--review-reports-defects-not-taste),
[`testing/checklist.yml`](./testing/checklist.yml) `not_findings`, and
[`reference/known-drift.md`](./reference/known-drift.md) for pre-existing debt. In particular: pre-existing
`any` or `console.*`, formatting Prettier owns, `import { h }`, in-file `jest.setTimeout`,
`querySelector('.ss__…')` in tests, and requests to extract or DRY something up with no rule behind them.

## Posting

An assistant drafts the review **as text** in the conversation. Posting comments, approving or requesting
changes on GitHub happens only when the developer explicitly asks for it (Constitution §8).
