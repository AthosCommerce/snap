# Testing a change by hand: demo store test plans, run by you or by Claude

Every change ends with a **test plan**: numbered steps, each with a clickable link, an action and an
expected result. Claude writes it from the diff. When a browser tool is available, Claude **runs it step
by step in a visible Chrome window** so you can watch. When one isn't, you follow the same plan by hand.
Commands: `/snap-manual-test` (Claude Code) · `/manual-test` (Copilot).

Manual tests back up the automated ones; they don't replace them. A bug fix still needs a Jest or Cypress
test that fails without the fix (Constitution §6), because nothing here runs in CI.

## 1. Where to test: the demo map

Start the demo with `npm run dev` (monorepo root). Pages are served at `https://localhost:2222`
(self-signed certificate: accept it once). All three stores use site `atkzs2`. **`dress`** is the query
the Cypress suite relies on to return results, facets and several pages.

| Store | What it is | Use it for |
|---|---|---|
| `/snap/` | Standard Snap: the project's own JSX components and middleware | controller, store, client, URL, tracking, events, and the component library used directly |
| `/templates/` | Snap Templates: config + themes + library templates | templates, theme overrides, layouts, `theme.extends`, the lint/config surface |
| `/hybrid/` | Templates components inside a standard integration | changes that must work in both models |

| Page | Snap | Templates | Hybrid | Exercises |
|---|---|---|---|---|
| Search results | [index](https://localhost:2222/snap/index.html?q=dress) | [index](https://localhost:2222/templates/index.html?q=dress) | [index](https://localhost:2222/hybrid/index.html?q=dress) | search, facets, filters, sorting, paging, results, banners, and autocomplete (type in the header search box) |
| Category | [category](https://localhost:2222/snap/category.html) | [category](https://localhost:2222/templates/category.html) | [category](https://localhost:2222/hybrid/category.html) | search with a category context (background filters), no query |
| Product page | [product](https://localhost:2222/snap/product.html) | [product](https://localhost:2222/templates/product.html) | [product](https://localhost:2222/hybrid/product.html) | product-page recommendations (`similar` profile) |
| Recommendations | [recommendations](https://localhost:2222/snap/recommendations.html) | [recommendations](https://localhost:2222/templates/recommendations.html) | [recommendations](https://localhost:2222/hybrid/recommendations.html) | recommendation templates and carousels |
| Bundle | [bundle](https://localhost:2222/snap/bundle.html) | [bundle](https://localhost:2222/templates/bundle.html) | [bundle](https://localhost:2222/hybrid/bundle.html) | bundle recommendations (add-to-cart of several products) |
| Email recs | [email](https://localhost:2222/snap/email.html) | [email](https://localhost:2222/templates/email.html) | [email](https://localhost:2222/hybrid/email.html) | email recommendation rendering |
| Finder | [finder](https://localhost:2222/snap/finder.html) | | [finder](https://localhost:2222/hybrid/finder.html) | finder controller (dropdown and hierarchy) |
| Cart | [cart](https://localhost:2222/snap/cart.html) | | | `cart` recommendations, cart tracking |
| Order | [order](https://localhost:2222/snap/order.html) | | | order / purchase tracking (see `tests/cypress/e2e/tracking/`) |

**Deep links**: the default URL format is `?q=<query>&page=<n>#/filter:<field>:<value>/sort:<field>:<direction>`,
e.g. [`?q=dress#/filter:collection_name:Tops`](https://localhost:2222/templates/index.html?q=dress#/filter:collection_name:Tops)
or [`?q=dress&page=2`](https://localhost:2222/snap/index.html?q=dress&page=2). A range filter is
`filter:<field>:<low>:<high>`. Use these so each step opens straight into the state it tests.

**Storybook** (components): `npm run storybook:preact`, then
`http://localhost:6006/?path=/story/<title>--<export>`, with the story's `title` lowercased and `/`
turned into `-`. For example `title: 'Molecules/Pagination'`, `export const Default` →
[`?path=/story/molecules-pagination--default`](http://localhost:6006/?path=/story/molecules-pagination--default).
Use `--docs` for the docs page.

**Real sites** (a snapp in `packages/snapps/`): mockups at `https://localhost:3333/<page>.html`, set up as in
[`contributing.md` §5](../contributing.md#5-check-it-on-a-real-site-when-the-change-affects-what-a-site-renders).
Checking the *live* storefront through the Snapfu extension stays manual; Claude's browser doesn't have
the extension.

## 2. Writing the plan

Pick pages by what the change touches, not by habit:

| Change | Test at least |
|---|---|
| a component or prop | its Storybook story **and** one demo page that renders it (usually Templates) |
| a theme or layout | the same page in Templates on desktop **and** mobile width; a second theme if it's shared code |
| search controller, store, URL, filters | Snap and Templates search results, with deep links for the state (filter, page, sort) and **Back** in the browser |
| autocomplete | type into the header search box on Snap and Templates; arrow keys, Enter, terms, then the results page |
| recommendations | product, recommendations and bundle pages; email if the template is shared |
| tracking or events | the page that fires it; check the request in the network log (beacon `analytics.athoscommerce.net`, API `atkzs2.a.athoscommerce.net`) |
| finder | Snap and Hybrid finder |
| anything in templates config | Templates and Hybrid |

Every plan includes, where they apply:
- **The happy path** with the exact values you expect, not "looks right".
- **Edge cases from the code**: no results (`?q=zzzzqqq`), a value of `0`, an empty or missing option,
  the first and last page, a single result.
- **Didn't break**: the same page in a store or theme the change shouldn't affect.
- **Mobile width** (e.g. 390×844) for anything visual.
- **Console**: no new errors (see §3 for the noise to ignore).
- **For a bug**: the reproduction. It fails *before* the fix and passes after. Run it before you change code
  (the bug route in [`core/spec-driven.md`](../core/spec-driven.md)).

If a step needs a temporary demo config change (e.g. a new prop in
`packages/snap-preact-demo/templates/src/index.tsx`), write it as a setup step marked **revert after**.

### Plan format

```markdown
## How to test

Setup: `npm run dev` (root). Storybook for step 1: `npm run storybook:preact`.

| # | Open | Do | Expect |
|---|---|---|---|
| 1 | [Pagination story](http://localhost:6006/?path=/story/molecules-pagination--default) | set `hideFirst` on in Controls | the "1" page link disappears; the others stay |
| 2 | [Templates search, page 3](https://localhost:2222/templates/index.html?q=dress&page=3) | look at the pagination | first, previous, pages 2–4, next, last; page 3 is active |
| 3 | same page | click page 4 | URL has `page=4`, results change, page 4 is active, no console errors |
| 4 | [Snap search](https://localhost:2222/snap/index.html?q=dress) | resize to 390×844 | pagination wraps without overflow (unchanged by this PR) |
```

The same block goes in the PR description (`## How to test`) and, for QA, in the ticket's QA Note.

## 3. How Claude runs a plan

The repo's [`.mcp.json`](../../../.mcp.json) (Claude Code) and [`.vscode/mcp.json`](../../../.vscode/mcp.json)
(Copilot agent mode in VS Code) register the **Playwright MCP** server, pinned to `@playwright/mcp@0.0.86`. It drives
a **visible** Chrome window (`--browser chrome`), accepts the demo's self-signed certificate
(`--ignore-https-errors`), and starts from a fresh profile each session (`--isolated`). Your first use asks
you to approve the server. Snapshots and screenshots go to `.playwright-mcp/` (gitignored).

For each step, Claude:
1. opens the link (`browser_navigate`), or resizes (`browser_resize`) for a mobile step;
2. does the action (`browser_click`, `browser_type`, `browser_select_option`, `browser_press_key`);
3. reads the page (`browser_snapshot`) and compares it to **Expect**. It checks the console
   (`browser_console_messages`) and, for tracking or URL steps, the requests (`browser_network_requests`);
4. reports one line, ✅ or ❌, with what it saw, and takes a screenshot (`browser_take_screenshot`) on failure
   or when the result is visual;
5. on ❌, **stops and asks**: continue, or fix first. It doesn't change code mid-run unless you say so.

It ends with the results table (step, result, evidence) and a reminder of which regression test the change
still needs.

**Console noise to ignore**: the Snap logger's styled `[LOG]` lines (version banner, `event ~ init ::
FINISHED`) are normal in development. Errors and warnings are not.

**No browser available?** That happens when the server isn't approved, there's no display, or the assistant
has no MCP. Claude says so and hands you the plan to run by hand.

**Demo already running?** Check first (`curl -sk -o /dev/null -w '%{http_code}' https://localhost:2222/snap/`).
Starting a second `npm run dev` fails with `EADDRINUSE` on 2222. That just means your own server is
already up; use it.

**WSL**: the window opens through WSLg (`DISPLAY` set). Without a display, add `--headless` to the server
args locally. You lose the live view, but steps and screenshots still work.
