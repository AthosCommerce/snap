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
The **live storefront** runs your local bundle through the Snapfu extension, and Claude can drive it
after a one-time setup ([§4](#4-live-storefront-checks)).

| Target | Address | Needs | Ask for it with |
|---|---|---|---|
| Demo store | `https://localhost:2222/snap/`, `/templates/`, `/hybrid/` | `npm run dev` at the root | `/snap-manual-test --changed`, or the steps in quotes |
| Snapp mockup | `https://localhost:3333/<page>.html` (the files in the snapp's `public/`) | the snapp linked and both dev servers running ([`snapps.md`](../setup/snapps.md#steps)) | `/snap-manual-test "on the snapp at https://localhost:3333/<page>.html: <steps>"` |
| Live storefront | the store's own URL, with Snapfu serving `https://localhost:3333/bundle.js` | the snapp running, plus the [§4](#4-live-storefront-checks) setup | `/snap-manual-test "check on the live site <url>: <steps>"` |

Run them in that order: each is slower to set up than the one before. **The live site is tested only
when the request, or an approved [run plan](../core/run-plan.md), names it.**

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

## 4. Live storefront checks

The internal process doc ([`setup/manual-steps.md`](../setup/manual-steps.md)) holds the verified record of
this setup. This section is the procedure.

### Which browser each target uses

| Target | Browser | Setup |
|---|---|---|
| Demo store, snapp mockup | the repo's Playwright server ([`.mcp.json`](../../../.mcp.json)): Google Chrome, self-signed certificates accepted | approve `playwright` once |
| Live storefront, checked by you | your own Chrome with Snapfu loaded ([`contributing.md` §1](../contributing.md#1-set-up-once)) | none beyond the snapp running |
| Live storefront, checked by Claude | Playwright's own Chromium with Snapfu loaded, through a **local** override of the `playwright` server | the one-time setup below |

Google Chrome stopped loading unpacked extensions from the command line in version 137, so the repo's
server can't load Snapfu. Playwright's Chromium still can. Once the override is in place it handles the
demo store and the mockup too.

### One-time setup

Claude runs steps 1–4 after your go-ahead; step 5 is yours. `npm run doctor -- --live` checks each one.

1. **Clone the extension** next to the monorepo, if it isn't already:
   `git clone git@github.com:AthosCommerce/snapfu-extension.git ../snapfu-extension` (load its `release` folder).
2. **Install the matching Chromium**: `npx -y -p @playwright/mcp@0.0.86 playwright install chromium`. It
   downloads to `~/.cache/ms-playwright/` and changes nothing in the repo. Keep the version equal to the
   one in `.mcp.json`. A plain `npx playwright` takes the newest Playwright, whose Chromium can stop
   matching.
3. **Write the override config** to `~/.config/playwright-mcp/snap-snapfu.json`, with absolute paths:
   ```json
   {
     "browser": {
       "browserName": "chromium",
       "isolated": false,
       "userDataDir": "<home>/.cache/ms-playwright/snap-mcp-profile",
       "launchOptions": {
         "channel": "chromium",
         "headless": false,
         "args": [
           "--disable-extensions-except=<path>/snapfu-extension/release",
           "--load-extension=<path>/snapfu-extension/release"
         ]
       },
       "contextOptions": { "ignoreHTTPSErrors": true }
     },
     "outputDir": "<path>/snap/.playwright-mcp"
   }
   ```
   `isolated: false` keeps one profile, so Snapfu settings and accepted certificates survive restarts.
4. **Register it for yourself only** (it overrides the project server without changing the repo):
   `claude mcp add playwright -s local -- npx -y @playwright/mcp@0.0.86 --config ~/.config/playwright-mcp/snap-snapfu.json`
5. **Restart Claude Code.** `claude mcp get playwright` should show the local config with `--config`. To go
   back to the repo's server: `claude mcp remove playwright -s local`.

### Turning Snapfu on

Playwright can't click an extension's toolbar button, so Claude writes what the popup would write, from
the extension's service worker. With the store's page open, run this with `browser_run_code_unsafe`:

```js
async (page) => {
	const context = page.context();
	const worker = context.serviceWorkers().find((w) => w.url().startsWith('chrome-extension://')) || (await context.waitForEvent('serviceworker'));
	const hostname = new URL(page.url()).hostname;
	return worker.evaluate(async (hostname) => {
		const { hostnameConfigs = {} } = await chrome.storage.sync.get('hostnameConfigs');
		hostnameConfigs[hostname] = {
			intercepts: '*://snapui.athoscommerce.io/*/bundle.js*\n*://snapui.searchspring.io/*/bundle.js*',
			bundle: { url: 'https://localhost:3333/bundle.js', context: "shopper = {\n  id: 'snapdev'\n};", mergeContext: true, injectionTarget: '' },
			integrationCollapsed: false,
		};
		await chrome.storage.sync.set({ hostnameConfigs });
		const tabs = await chrome.tabs.query({ url: `*://${hostname}/*` });
		await Promise.all(tabs.map((tab) => chrome.storage.local.set({ [String(tab.id)]: { enabled: true, hostname } })));
		return { tabs: tabs.length, rules: (await chrome.declarativeNetRequest.getSessionRules()).length };
	}, hostname);
};
```

The site config is Snapfu's own default (`defaultHostnameConfig` in the extension's
`src/utilities/utilities.ts`, version 1.7.0): it blocks both live bundles and allows the local one. The
toggle alone adds no rules. Snapfu 1.7.0 reports **4 rules** once both are set.

Then **reload**, and before trusting any result, check with `browser_network_requests` that `bundle.js`
came from `localhost:3333`. If the live bundle still loaded, the test silently ran against the released
code. Snapfu's *Integration Details* should show the `lerna.json` version.

To turn it off at the end, set `enabled: false` the same way for those tabs (or remove the site's entry
from `hostnameConfigs`).

### When a live check gets stuck

| Problem | Do this |
|---|---|
| the autocomplete overlay covers buttons | type and use keys instead of clicking |
| the search input is behind an icon | open it first |
| a marketing pop-up steals focus | press Enter on the input itself, or close the pop-up |
| the page never finishes loading (trackers, ads) | wait for the URL or an element to change, not for the load event |
| results look like the released code | check `bundle.js` came from `localhost:3333`; turn Snapfu on again and reload |

When done, turn Snapfu off and clean up the snapp ([`snapps.md` → Cleaning up](../setup/snapps.md#cleaning-up)).
Results that go into the repo or a PR never name the site or its IDs.
