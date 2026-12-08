# docs/skills

Developer guides for the Snap monorepo, for human developers and AI coding assistants alike.

**This is a router. Read this file, then open only the leaf you need.** Files are small so a task
costs one or two short reads. `.yml` files hold lookup data (checklists, touchpoints, catalogues);
`.md` files hold prose and code skeletons.

These pages are **repo-internal**. They are not registered in `docs/documents.js`, so they never
appear on the integrator docs site. Integrator docs are the top-level `docs/*.md` files.

## Where the rules live

| Source | Owns |
|---|---|
| [`/AGENTS.md`](../../AGENTS.md) | stack, commands, CI order, **Standards**, testing, gotchas |
| [`packages/snap-preact/components/AGENTS.md`](../../packages/snap-preact/components/AGENTS.md) | component rules |
| [`packages/snap-preact/AGENTS.md`](../../packages/snap-preact/AGENTS.md) | Snap Templates theming / selectors / lint plugin |
| [`docs/AGENTS.md`](../AGENTS.md) | integrator docs rules |
| [`CONSTITUTION.md`](./CONSTITUTION.md) | the 11 articles that govern all of the above and how they are applied and reviewed. Cite as `Constitution §5` |

`docs/skills/` adds the **how**: recipes, touchpoints, catalogues and procedures. Where it and an
`AGENTS.md` disagree, the `AGENTS.md` wins.

## Start here

| File | What |
|---|---|
| [`setup/manual-steps.md`](./setup/manual-steps.md) | **Pre-flight for every task and test.** Athos employees read the internal process doc it links; it also lists the steps only you can do |
| [`contributing.md`](./contributing.md) | **New here or starting a change?** The whole flow from clone to PR, plus every surrounding repo (snapfu, the extension, snapfu-library, snapps, snap-action) and how a release reaches sites |
| [`CONSTITUTION.md`](./CONSTITUTION.md) | **The keystone.** Read before proposing a plan |
| [`assistant-framework.md`](./assistant-framework.md) | every agentic file in this repo, who reads it, when it loads, how to use the commands |
| [`core/verify.yml`](./core/verify.yml) | the commands that decide whether a change is correct |
| [`core/copy-from.yml`](./core/copy-from.yml) | the reference file to copy for each kind of change |
| [`core/touchpoints.yml`](./core/touchpoints.yml) | which checklist lists every file a change must touch |
| [`core/spec-driven.md`](./core/spec-driven.md) | which route a change takes: direct, tinyspec, bug triage, or full spec |
| [`core/run-plan.md`](./core/run-plan.md) | end-to-end runs: one go-ahead on a written plan, then clone → reproduce → fix → browser test → clean up |

## By what you are doing

| Doing | Read |
|---|---|
| Making any change, start to finish / understanding the surrounding repos | [`contributing.md`](./contributing.md) |
| Setting up the repo / something in the environment is broken | [`setup/README.md`](./setup/README.md) · `npm run doctor` |
| Working on a customer implementation against local Snap | [`setup/snapps.md`](./setup/snapps.md) |
| Building or changing a component | [`components/README.md`](./components/README.md) → [`touchpoints.yml`](./components/touchpoints.yml) |
| Using or adding a hook | [`components/hooks.yml`](./components/hooks.yml) |
| Something in a component behaves oddly | [`components/gotchas.yml`](./components/gotchas.yml) |
| Controllers, stores, client, URL manager, events, tracking, plugins, `Snap` | [`architecture/README.md`](./architecture/README.md) → [`extending.yml`](./architecture/extending.yml) |
| Writing or fixing a test | [`testing/README.md`](./testing/README.md) → [`recipes.md`](./testing/recipes.md) → [`checklist.yml`](./testing/checklist.yml) |
| Cypress | [`testing/e2e.md`](./testing/e2e.md) |
| Testing a change on the demo store, a snapp or a live site (a plan with links, run by you or by Claude in a browser) | [`testing/manual.md`](./testing/manual.md) |
| Updating docs for a code change | [`docs-updates/README.md`](./docs-updates/README.md) |
| Investigating a bug reported on a customer site, end to end in one go | [`bugs.md`](./bugs.md) → [`core/run-plan.md`](./core/run-plan.md) |
| Checking my branch before a PR | [`self-review.md`](./self-review.md) |
| Reviewing someone else's PR | [`code-review.md`](./code-review.md) |
| Docs/code mismatches already known | [`reference/known-drift.md`](./reference/known-drift.md) |

[`index.yml`](./index.yml) is the same map in machine-readable form.

## Keeping this current

Changing a convention means changing its source (`AGENTS.md` or the leaf here) **and** every router
that points at it, in the same PR. The router map is in
[`assistant-framework.md` §3](./assistant-framework.md#3-every-agentic-file).
