# End-to-end runs: one go-ahead, then every phase

A reported bug or a change that needs a real site takes many steps: clean up an old snapp, clone the new
one, install, reproduce on the released version, link local Snap, reproduce again, write a failing test,
fix, run the gates, test on the demo store, the snapp and the live site, review, and clean up. Asking
for a go-ahead before each one stalls the work. An **end-to-end run** asks once, for the whole list,
then runs it and stops only when something needs you.

Constitution §8 still holds. The go-ahead covers a **written list** of every command that changes state
and every file to edit, so nothing runs that you didn't see. Work still happens one task at a time and
each step is reported as it finishes. Only the waiting between steps goes.

Used by `/snap-bug`, `/snap-contribute` (for a real-site check) and `/snap-manual-test` (for a run
across the demo store, a snapp and the live site).

## 1. Before the plan (read-only, no go-ahead needed)

1. **Pre-flight** ([`setup/manual-steps.md`](../setup/manual-steps.md)): read the internal process doc,
   or say it can't be read.
2. **Environment**: `npm run doctor` (add `-- --live` when the run includes a live site). Check which
   dev servers are already up (`curl -sk -o /dev/null -w '%{http_code}' https://localhost:2222/snap/`, and
   `:3333/bundle.js`).
3. **Understand the task**: for a bug, read the report, find the snapp remotely and triage
   ([`bugs.md` §1–4](../bugs.md#1-read-the-report)). Triage often ends the work here (already fixed, or
   the site's own code), and then nothing is cloned.
4. **Route** ([`spec-driven.md`](./spec-driven.md)). A change on the *Spec first* list doesn't go through
   a run plan: it goes through the Spec Kit commands, each stopping for review.

## 2. The run plan (the one go-ahead)

Show it as one message:

| Part | What it lists |
|---|---|
| **Manual steps first** | each step from [`manual-steps.md` §2](../setup/manual-steps.md#2-steps-only-you-can-do) the run needs and that the doctor shows isn't done. You do these, then approve |
| **Commands that change state**, in order | e.g. remove the old snapp ([`snapps.md` → Cleaning up](../setup/snapps.md#cleaning-up)), `git clone … packages/snapps/<site>`, `npm install`, the version edit in the snapp's `package.json`, `npm run clean && npm install && npm run build`, dev servers started in the background, `playwright install chromium` |
| **Files to edit** | the failing test, then the fix, one file per line, plus siblings to check ([`touchpoints.yml`](./touchpoints.yml)) |
| **Test targets** | demo store pages, the snapp mockup, and the live site **only if you asked for it** ([`testing/manual.md`](../testing/manual.md)) |
| **Clean-up** | what is removed or reverted at the end |
| **Stop conditions** | the list in §4 |

Leave customer names, domains and siteIds out of anything that will be committed. The run plan itself
is chat, not a file.

## 3. Running it

After the go-ahead, run the phases in order without waiting between them. Print one line per step:
`Phase · step ✅|❌ — what happened`.

| Phase | Steps | Guide |
|---|---|---|
| Clean slate | stop nothing of yours; remove the previous snapp, its root symlink, the lockfile change and the Nx cache | [`snapps.md` → Cleaning up](../setup/snapps.md#cleaning-up) |
| Released version (bugs) | clone, `npm install` with the snapp's own version, run the snapp, reproduce on the mockup (and the live site if asked) | [`bugs.md` §5](../bugs.md#5-reproduce-on-the-snapp-released-snap-first-then-local-snap) |
| Local Snap | version to `lerna.json`, `clean && install && build`, `npm run doctor -- --snapp <site>` passes, reproduce again | [`snapps.md` → Steps](../setup/snapps.md#steps) |
| Failing test | write it, run it, show that it fails for the right reason | [`bugs.md` §6](../bugs.md#6-narrow-it-to-snap-and-write-the-failing-test) |
| Fix | one file at a time, each reported | `snap-component` · `snap-core` |
| Gates | `npm run lint && npm run typecheck:tests && npm run test:core`, plus [`verify.yml`](./verify.yml) conditionals | |
| Browser | the test plan on the demo store, then the snapp mockup, then the live site if asked: each target slower to set up than the one before | [`testing/manual.md`](../testing/manual.md) |
| Review | `/snap-self-review`, including the customer-data check | [`self-review.md`](../self-review.md) |
| Clean up | Snapfu toggle off, dev servers the run started stopped, snapp removed unless you want to keep it, temporary demo edits reverted, `npm run doctor` | [`snapps.md` → Cleaning up](../setup/snapps.md#cleaning-up) |
| Hand over | verdict and root cause, results table, commit message and PR text, draft reporter reply | [`bugs.md` §8](../bugs.md#8-hand-over) |

## 4. Stop conditions

Stop, report, and wait when:

- a step fails in a way the plan didn't expect (an unexpected ❌, a failing gate, a doctor failure);
- the bug **doesn't reproduce**, or reproduces only on the released version (already fixed on `develop`);
- the cause is the site's own code, or the fix needs a public-interface change or another route
  (Constitution §2, [`spec-driven.md`](./spec-driven.md));
- the next step needs a command or a file that isn't on the approved plan;
- a manual step is needed ([`manual-steps.md` §2](../setup/manual-steps.md#2-steps-only-you-can-do));
- a decision is yours: a clarify question, a choice between fixes, what "correct" behaviour is;
- anything would commit, push, open a PR, post a message or touch a snapp's git (Constitution §8).

After a stop, a new go-ahead covers the rest of the plan, changed or not.
