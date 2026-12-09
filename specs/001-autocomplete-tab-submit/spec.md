# Feature Specification: Only the active autocomplete tab submits the search

**Feature Branch**: `feat/SE-400`

**Created**: 2026-12-09

**Status**: Draft

**Ticket**: SE-400 "Autocomplete Tabs Bug" (Asana, Snap Team Kanban)

**Input**: User description: "On a tabbed Snap Templates autocomplete, every tab submits the search, so a
spelling correction from a tab the shopper isn't viewing leaks into the search URL as `fallbackQuery`
(brixton.com: 'black beanies' → `fallbackQuery=block beanies` from the Blog tab). Only the active tab should
submit; only its correction should be sent; both submit paths behave the same; non-tabbed autocomplete is
unchanged; a test that fails without the fix is included."

## Context

A tabbed autocomplete shows results from several catalogs (for example Products, Blog, Pages) behind
one search box, one tab per catalog. Each tab searches its own catalog for what the shopper types, and
each catalog can return its own spelling correction for the query. Today, when the shopper submits the
search, **every tab** submits it, whether or not the shopper is looking at it. Whichever correction a tab
received ends up in the results-page URL as `fallbackQuery`, and every results tab then uses it.

Observed: with Products active, typing "black beanies" and pressing Enter produced
`?q=black+beanies&fallbackQuery=block+beanies&tab=prod`. Products returned no correction; the Blog
catalog returned "block beanies". When the autocomplete is configured with an action URL, an inactive tab
can also send the shopper to the wrong results tab, because each tab's submission carries its own tab
parameter.

The site-level workaround (turning spelling correction off on the secondary tabs, as brixton.com did)
removes spelling correction from those tabs entirely. This fix makes that workaround unnecessary.

## Clarifications

### Session 2026-12-09

- Q: Should the switch that silences an inactive tab's submission be a public, documented controller
  setting, or kept internal? → A: Public setting on the autocomplete controller config, documented as
  managed by Snap Templates (not to be set manually). This follows the existing runtime-managed redirects
  setting. Reusing the bind-time submit setting was rejected because Snap Templates would overwrite the
  integrator's value.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Search from the active tab uses only that tab's correction (Priority: P1)

A shopper types a query into a tabbed autocomplete while viewing one tab and submits it. The results page
opens with the shopper's query, on the tab they were viewing, with that tab's spelling correction, if any,
and never another tab's.

**Why this priority**: This is the reported bug. A wrong `fallbackQuery` changes what every results tab
searches for, so shoppers see results for a query they didn't type ("block beanies" instead of
"black beanies").

**Independent Test**: Configure an autocomplete with two tabs whose catalogs disagree about the
correction for one query (one returns a correction, the other returns none). With the no-correction tab
active, submit the query and inspect the resulting URL.

**Acceptance Scenarios**:

1. **Given** a tabbed autocomplete with Products active, Products returns no correction and Blog returns
   "block beanies" for "black beanies", **When** the shopper submits "black beanies", **Then** the URL has
   `q=black beanies`, `tab=<Products>` and **no** `fallbackQuery`.
2. **Given** a tabbed autocomplete whose active tab returns a correction, **When** the shopper submits,
   **Then** `fallbackQuery` equals the active tab's correction.
3. **Given** two tabs that each return a different correction, **When** the shopper submits from tab A,
   **Then** `fallbackQuery` is tab A's correction, never tab B's.

---

### User Story 2 - Switching tabs changes whose correction is used (Priority: P1)

A shopper switches tabs inside the autocomplete before submitting. The submission now belongs to the
newly active tab: its correction, its tab parameter, its results tab.

**Why this priority**: Tabs exist to let shoppers choose; a fix that only works for the default tab is
the same bug from the other side.

**Independent Test**: Start on the default tab, switch to a second tab in the autocomplete, submit, and
check the URL carries the second tab's parameter and correction (or no correction).

**Acceptance Scenarios**:

1. **Given** the shopper switched from Products to Blog in the autocomplete, and Blog returns
   "block beanies", **When** they submit "black beanies", **Then** `fallbackQuery=block beanies` and the
   tab parameter is Blog's.
2. **Given** the shopper switched from Blog back to Products, **When** they submit, **Then** the
   previously active Blog tab no longer contributes anything to the submission.
3. **Given** an earlier submit left a correction behind on the form (submission cancelled by a
   before-submit hook, or the page restored with browser back/forward), **When** the shopper submits from a
   tab that has no correction, **Then** the URL has no `fallbackQuery`.

---

### User Story 3 - Both ways of submitting behave the same (Priority: P2)

Some sites submit through the page's search form; others are configured with an action URL and submit
when the shopper presses Enter. Both paths apply the same rule.

**Why this priority**: Both paths have the bug today; fixing only one leaves half of the sites affected.

**Independent Test**: Run the P1 scenarios once with a form-based setup and once with an action URL
configured.

**Acceptance Scenarios**:

1. **Given** an autocomplete inside a search form (no action URL), **When** the shopper submits,
   **Then** User Stories 1 and 2 hold.
2. **Given** an autocomplete with an action URL configured, **When** the shopper presses Enter,
   **Then** User Stories 1 and 2 hold, and the shopper lands on the active tab's results tab.

---

### User Story 4 - Sites without tabs see no change (Priority: P2)

Sites with a single, non-tabbed autocomplete keep today's behaviour exactly: their correction is
submitted as `fallbackQuery` as before.

**Why this priority**: Most sites are not tabbed; the fix must not regress them.

**Independent Test**: Run the existing non-tabbed autocomplete tests and a submit with a correction; the
URL is unchanged from current behaviour.

**Acceptance Scenarios**:

1. **Given** a non-tabbed autocomplete whose search returns a correction, **When** the shopper submits,
   **Then** `fallbackQuery` equals that correction, as today.
2. **Given** a tabs configuration with only one tab, **When** the shopper submits, **Then** that tab
   submits normally.

### Edge Cases

- **Submit before the autocomplete has ever opened.** The shopper types and presses Enter before the
  tabbed dropdown has rendered once. Only the default tab submits.
- **Active tab still loading.** The submission waits for the active tab's search to finish, as today, so
  its correction (or lack of one) is known.
- **Submission cancelled** by a before-submit hook. Nothing is submitted. A later submission from a
  tab without a correction carries no leftover `fallbackQuery` (User Story 2, scenario 3).
- **Integrator before-submit hooks** run only for the tab that actually submits, so they no longer fire
  once per tab.
- **No tab is gated** (non-tabbed or single tab). Behaviour is identical to today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: On a tabbed autocomplete, exactly one tab, the active one, MUST handle a submission. Inactive
  tabs MUST NOT add a `fallbackQuery`, fire before-submit hooks, change the URL, or submit the page.
- **FR-002**: The submitted `fallbackQuery` MUST equal the active tab's spelling correction when it has
  one, and MUST be absent when it has none, including when an earlier submit left one on the form.
- **FR-003**: When the shopper switches tabs, the newly active tab MUST become the only tab that handles
  submission, with no page reload.
- **FR-004**: Before any tab switch, including before the autocomplete has rendered for the first time,
  only the default tab MUST handle submission.
- **FR-005**: FR-001 to FR-004 MUST hold for both submission paths: form submit, and Enter with an action
  URL configured.
- **FR-006**: A non-tabbed autocomplete, and a tabs configuration with fewer than two tabs, MUST behave
  as before, with one exception: FR-002's removal of a leftover `fallbackQuery` from an earlier
  submit applies to every autocomplete, because that stale value is also wrong without tabs.
- **FR-007**: An inactive tab MUST NOT interfere with the active tab's submission: it neither blocks nor
  delays it.
- **FR-008**: The fix MUST include an automated test that fails without it: with two tabs that disagree
  about the correction, submitting from the tab without a correction produces no `fallbackQuery`.
- **FR-009**: The switch that silences an inactive tab's submission MUST be a public autocomplete
  controller setting that can change at runtime. It MUST be documented as managed by Snap Templates and
  not to be set manually. How tabbed autocomplete submission works MUST be documented for integrators.

### Key Entities

- **Autocomplete tab**: one catalog behind the shared search box. It has an id, a URL parameter value, its
  own search results and its own spelling correction. Exactly one tab is active at a time.
- **Submission**: the shopper's act of submitting the shared search box, by form submit or by Enter with an
  action URL. It produces the results-page URL: query, tab parameter and, when the active tab has a
  correction, `fallbackQuery`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In the reproduction ("black beanies", Products with no correction active, Blog returning
  "block beanies"), 0 out of 10 consecutive submissions carry a `fallbackQuery` (today: 10 of 10).
- **SC-002**: After switching tabs, 100% of submissions carry the newly active tab's correction and tab
  parameter, and none carry the previous tab's.
- **SC-003**: Each submission triggers exactly one before-submit hook run and one page navigation,
  regardless of how many tabs are configured (today: one per tab).
- **SC-004**: Existing non-tabbed autocomplete behaviour has zero regressions: every existing automated
  autocomplete test passes unchanged.
- **SC-005**: After release, sites can turn spelling correction back on for secondary tabs (e.g.
  brixton.com Blog and Pages) without the wrong correction reaching the URL.

## Assumptions

- **Approach validated.** The ticket comments record a root cause and fix shape (only the active tab
  handles submission; the gate is set at start-up and on each tab switch, next to the existing gating of
  redirects on inactive tabs). The developer and a reviewer both reproduced the bug and the fix locally.
  The plan uses that shape.
- **Gating comes first.** A gated tab behaves like a tab that is not bound to submission at all. It
  doesn't intercept the event, so the active tab's handling is unaffected (FR-007).
- **Autocomplete start-up.** The autocomplete's active tab at start-up is the default tab. Unlike search
  tabs, autocomplete tabs don't read the active tab from the URL.
- **Single-tab case.** No tab manager exists when fewer than two tabs are configured, so nothing is
  gated (FR-006).
- **Out of scope**: removing `spellCorrection: false` from brixton.com's Blog and Pages tabs. That is
  a follow-up in the site's own repository after this ships. Search (results-page) tabs aren't affected
  by this bug and aren't changed.
- **Precedent** (Constitution §1): the existing inactive-tab redirect gating in the Snap Templates tab
  manager. The fix extends that mechanism rather than adding a parallel one (§3).
