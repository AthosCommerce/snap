# Self-review before a PR

The pre-flight scan of **your own branch**, by hand or by an assistant (`/snap-self-review` in Claude
Code, the `/self-review` prompt in Copilot). It turns [`/AGENTS.md` → *Before opening a PR*](../../AGENTS.md#before-opening-a-pr)
into steps. Reviewing **someone else's** diff is [`code-review.md`](./code-review.md).

The output is a report. It never ends in a commit, push or PR (Constitution §8).

## 1. Read your whole diff

```bash
git fetch origin develop
git diff --stat origin/develop...HEAD
git diff origin/develop...HEAD
git status --short          # untracked files are part of the change too
```

Read all of it, generated code included. You must be able to explain every line.

## 2. Run the gates

```bash
npm run lint
npm run typecheck:tests
npm run test:core
```

Plus the conditional checks in [`core/verify.yml`](./core/verify.yml): `npm run build:sitemap -- --check`
when stories, READMEs or `documents.js` changed; `npm run build && npm run test:e2e` when rendered
output or Cypress specs changed. Report each command with pass or fail. A failing gate is the first finding.

## 3. Completeness: did you touch every touchpoint?

Open [`core/touchpoints.yml`](./core/touchpoints.yml) for each kind of change in the diff and confirm
every listed file. The silent ones, which the build won't catch:

- new component missing from `components/src/index.ts`, the `themeComponents.ts` blocks,
  `ALL_CUSTOM_COMPONENT_TYPES`, or `LibraryStore.ts`
- new lang keys missing from `library/languages/*.ts`
- a theme breakpoint spread missing in a tier `index.ts`
- a template default layout changed without updating `eslint/src/utils/banners.cjs`
- a new package or sub-export missing from `jest.base.config.json` / `tsconfig.test.json`
- a sibling controller (Search / Autocomplete / Recommendation) with the same bug left unfixed

## 4. Standards the tools can't see

Walk the [`/AGENTS.md` Standards](../../AGENTS.md#standards) against the **added and changed lines**:

| Check | Source |
|---|---|
| Public surfaces added / changed / removed, and whether any released one breaks | *Public interfaces* · Constitution §2 |
| Existing mechanism extended rather than a parallel one added; data in its owning layer | §3 |
| No new `any`, no forcing casts, `import type`, suppressions only with a reason | *Types* |
| `0` handled as a number, listeners in `useEffect` with cleanup, MobX properties set not replaced, tracking ids from `result.mappings.core`, errors kept and logged with `this.log` | *Correctness* |
| Component rules: `mergeProps` defaults, `{...styling}` first and nothing after, `ss__block__element--modifier`, no hardcoded text or colours, a11y roles, hidden ⇒ `null`, hooks before the override gate | [`components/AGENTS.md`](../../packages/snap-preact/components/AGENTS.md) · [`components/gotchas.yml`](./components/gotchas.yml) |
| Imports only from declared packages; no relative imports into another package | *Dependencies and imports* |

## 5. Scope hygiene

- One concern per PR. Unrelated fixes, refactors or formatting are split out or explained.
- No `console.log`, `debugger`, stray TODOs, commented-out code, or manual version bumps.
- Everything that existed for a removed thing is gone: grep the old name.
- No accidental files: snapp entries in `package-lock.json`, `.specify/feature.json`, local configs.
- **No customer data** ([`bugs.md`](./bugs.md#keep-customer-details-out-of-this-repo)): no site name, domain,
  siteId or customer URL in the diff, untracked files, `specs/` or `.specify/bugs/` artifacts, or commit
  messages. Check it, don't eyeball it:

  ```bash
  # names and siteIds of every snapp cloned here, plus domain-like strings on added lines
  terms=$(for d in packages/snapps/*/; do [ -f "$d/package.json" ] || continue; basename "$d"; node -e "console.log(Object.keys(require('./${d}package.json').athos?.siteId ?? {}).join('\n'))"; done | grep -v '^$')
  changes=$( { git diff origin/develop...HEAD; git diff HEAD; git ls-files -o --exclude-standard -z | xargs -0 -r cat; git log origin/develop..HEAD --format=%B; } 2>/dev/null )
  [ -n "$terms" ] && grep -n -i -F -f <(echo "$terms") <<< "$changes"
  grep -E '^\+' <<< "$changes" | grep -oiE '\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|io|shop|ca|uk|au|de|nz)\b' | grep -viE 'athoscommerce|searchspring|github|localhost|example|npmjs|jsdelivr|w3\.org|schema\.org|shopify\.com|bigcommerce\.com|claude\.(ai|com)|anthropic' | sort -u
  ```

  Any hit from the first grep is a finding. The second lists domains for you to judge; replace a
  customer's with synthetic data (`example-store.com`, `MockData`).

## 6. Tests

[`testing/checklist.yml`](./testing/checklist.yml) `done_when`: behaviour is tested, the regression
test fails without the fix, assertions are exact, there is no `it.only`, `debug()` or fixed wait, and
names match bodies. Recipes: [`testing/recipes.md`](./testing/recipes.md).

## 7. Docs

[`docs-updates/README.md`](./docs-updates/README.md): every readme, story, package README and
`docs/*.md` describing what changed is updated, examples are valid, and the sitemap is regenerated.

## 8. The PR itself

- Branch off `develop`. Conventional-commit title (`npm run commit`); the release notes are generated from it.
- The description lists **interface changes** (added / changed / removed; breaking or not) and explains
  anything not self-evident.
- If the change went through a Spec Kit route, the `specs/…` or `.specify/bugs/…` artifact is committed
  and still true.

## Reporting

Lead with **what is wrong or missing**, each with the file, the line, and the rule (article,
`AGENTS.md` standard or touchpoint). Then list what you checked and found clean, so the scan is
verifiable. Skip the non-findings in [`CONSTITUTION.md` §9](./CONSTITUTION.md#9--review-reports-defects-not-taste)
and [`testing/checklist.yml`](./testing/checklist.yml) `not_findings`. A suggested commit message or
PR body is welcome as text.
