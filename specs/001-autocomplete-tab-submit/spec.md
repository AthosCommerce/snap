# Feature Specification: Only the Active Autocomplete Tab Submits (SE-400)

**Feature Branch**: `fix/SE-400-redo`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "SE-400 Autocomplete Tabs Bug. On a Snap Templates autocomplete with tabs (autocomplete.tabs), every tab is bound to the same search input. When the shopper submits (form submit, or Enter when an action is configured), the spelling correction from a tab they are not viewing is added to the search URL as fallbackQuery. Reproduced on the demo: Products tab active (no correction), Blog tab corrects "black beanies" to "block beanies", and Enter goes to ?q=black+beanies&fallbackQuery=block+beanies&tab=prod. Reported on a customer site. Desired: a submit is handled once, by the active tab only; only the active tab's correction is sent as fallbackQuery; if the active tab has no correction there is no fallbackQuery; after switching tabs, the newly active tab's correction is used; both submit paths behave the same; autocomplete without tabs is unchanged. A failing regression test exists in TabManagerStore.test.ts."

## Clarifications

### Session 2026-12-10

- Q: When an autocomplete has no tabs and no correction, should a fallback query left in the form by an earlier submit also be removed? → A: Yes. A stale fallback query is removed on every autocomplete, tabbed or not (recommendation accepted during an uninterrupted run; developer to confirm).
- Q: Should limiting submits to the active tab be fully automatic, or should integrators also get a public per-tab switch? → A: Automatic only. Any setting the change relies on is documented as managed by Snap Templates, not for integrators to set (recommendation accepted during an uninterrupted run; developer to confirm).

## User Scenarios & Testing *(mandatory)*

Background: a site can split its autocomplete into tabs (for example *Products* and *Blog*), each backed by
its own catalog. All tabs listen to the same search box, so each one knows about the shopper's query and
each one may have its own spelling correction for it. The shopper only ever looks at one tab at a time:
the **active** tab.

### User Story 1 - Submitting sends only what the active tab knows (Priority: P1)

A shopper on a site with autocomplete tabs types "black beanies" while the Products tab is active. Products
has no spelling correction for that query; Blog (which the shopper is not looking at) would correct it to
"block beanies". The shopper submits the search. They land on the results page for exactly what they typed,
on the Products tab, with no correction borrowed from Blog.

**Why this priority**: This is the reported defect (a customer site). A correction from an unseen catalog
changes what the results page searches for, so shoppers get results for a query they never saw or chose.

**Independent Test**: On the demo store with two autocomplete tabs, type the query with the uncorrected tab
active, submit by each path, and read the resulting URL and the number of submissions.

**Acceptance Scenarios**:

1. **Given** Products is active with no correction and Blog has the correction "block beanies", **When** the
   shopper submits the search form (no action configured), **Then** exactly one submission happens and it
   carries the query "black beanies", the Products tab, and no fallback query.
2. **Given** the same state and an action URL configured, **When** the shopper presses Enter, **Then** the
   browser navigates once, to `?q=black+beanies&tab=prod` with no `fallbackQuery`.
3. **Given** the active tab has its own correction, **When** the shopper submits by either path, **Then** the
   fallback query sent is the active tab's correction.

---

### User Story 2 - Switching tabs changes what is submitted (Priority: P2)

The shopper opens the Blog tab in the autocomplete and then submits. The submission now follows Blog: its
correction (if any) and the Blog tab. If they switch back to Products and submit again, it follows Products,
and nothing left over from the earlier Blog submission is sent.

**Why this priority**: Tabs are switched freely while the dropdown is open; a fix that only works for the
default tab would leave the bug in place for anyone who switches.

**Independent Test**: Switch the active tab before submitting and check the submitted query, fallback query
and tab; then switch back and submit again from the same page.

**Acceptance Scenarios**:

1. **Given** the shopper switched to Blog, which corrects to "block beanies", **When** they submit, **Then**
   one submission carries `fallbackQuery=block beanies` and the Blog tab.
2. **Given** an earlier submission on this page left a fallback query in the form, and the now-active tab has
   no correction, **When** the shopper submits, **Then** no fallback query is sent.

---

### User Story 3 - Sites without tabs see no change (Priority: P3)

A site whose autocomplete has no tabs submits as it does today: its correction is sent as the fallback
query, and an integrator who turned off submit handling still has it off. The only difference is that a
fallback query left over from an earlier submit is no longer sent when there is no correction now.

**Why this priority**: Most sites have no tabs. The fix must not change their behaviour.

**Independent Test**: Run the existing untabbed autocomplete submit tests and the untabbed demo store; both
behave as before.

**Acceptance Scenarios**:

1. **Given** an untabbed autocomplete with a correction, **When** the shopper submits by either path, **Then**
   the submission carries that correction as the fallback query, as today.
2. **Given** an untabbed autocomplete with submit handling turned off by the integrator, **When** the shopper
   submits, **Then** the autocomplete does not handle the submit, as today.
3. **Given** an untabbed autocomplete whose form still holds a fallback query from an earlier submit, and no
   correction for the current query, **When** the shopper submits the form, **Then** no fallback query is
   sent.

---

### Edge Cases

- **Submitting right after page load**, before the shopper has touched the tabs: only the default tab submits.
  There must be no moment during start-up when every tab still submits.
- **Submitting while the active tab is still loading**: the submission waits for the active tab's results,
  as today; inactive tabs still do not submit.
- **Active tab has zero results but a correction**: the correction is still sent (unchanged behaviour).
- **Submit-time hooks** (integrator code that runs just before a submit): run once per submit, for the
  active tab only, so the tab identifier in the submission is the active tab's.
- **Integrator cancels the submit in a hook**, then switches tabs and submits again: the second submission
  follows the newly active tab only (covered by User Story 2, scenario 2).
- **Search input outside a form with no action configured**: unchanged (the existing warning is logged).
- **Inactive tabs keep searching**: their result counts in the tab selector still update as the shopper
  types; only submitting is limited to the active tab. Redirects on inactive tabs stay suppressed as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When autocomplete tabs are configured, one shopper submit (form submit, or Enter with an action
  configured) MUST produce exactly one submission or navigation.
- **FR-002**: That submission MUST be handled by the active tab only. Inactive tabs MUST NOT add anything to
  the submitted form or URL, navigate, or run submit-time hooks.
- **FR-003**: When the active tab has a corrected query, the submission MUST carry it as the fallback query.
- **FR-004**: When the active tab (or, without tabs, the autocomplete) has no corrected query, the
  submission MUST NOT carry a fallback query, including one left in the form by an earlier submission on
  the same page.
- **FR-005**: The tab identifier in the submission MUST be the active tab's.
- **FR-006**: After the shopper switches tabs, every later submission MUST follow the newly active tab
  (FR-002 to FR-005).
- **FR-007**: Both submit paths (form submit, and Enter with an action) MUST behave the same with respect to
  FR-001 to FR-006.
- **FR-008**: FR-001 to FR-007 MUST hold from the moment the search input is usable, before any tab
  interaction.
- **FR-009**: Autocomplete without tabs MUST behave as today, including sending its correction as the
  fallback query and honouring an integrator's choice to turn submit handling off. The one change is
  FR-004's removal of a stale fallback query, which applies to untabbed autocomplete too.
- **FR-010**: Inactive tabs MUST keep searching and showing their result counts; only submit handling is
  limited to the active tab.
- **FR-011**: Limiting submits to the active tab MUST happen automatically for every tabbed autocomplete,
  with no integrator configuration. The tabbed autocomplete documentation MUST state that only the active
  tab submits. If the change relies on a setting that integrators can see, its documentation MUST say it is
  managed by Snap Templates and is not meant to be set by hand.
- **FR-012**: Automated regression tests MUST cover both submit paths and fail without the change. (The
  failing tests are already committed in `TabManagerStore.test.ts`.)

### Key Entities

- **Autocomplete tab**: one catalog's view of the shared search box. Has an identifier used in the URL
  (`prod`, `blog`), its own results and, possibly, its own corrected query. Exactly one tab is active.
- **Submission**: what leaves the page when the shopper submits: the typed query, an optional fallback
  query (a correction), and the tab identifier.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In the reproduction (Products active with no correction, Blog correcting "black beanies"),
  0 of the submissions by either path carry a fallback query; the URL is exactly
  `?q=black+beanies&tab=prod`.
- **SC-002**: With two tabs, each shopper submit produces exactly 1 submission or navigation (today: 2).
- **SC-003**: When the active tab offers a correction, 100% of submissions carry exactly that correction,
  including after a tab switch.
- **SC-004**: Every existing untabbed autocomplete submit test passes without modification (the stale
  fallback query removal adds a test; it changes none).
- **SC-005**: The committed regression tests fail on the code before the change and pass after it.

## Assumptions

- **Active tab**: the one selected in the autocomplete's tab selector; on page load, the default tab.
- **Precedent**: inactive tabs already have redirects (single result, merchandising) turned off so they
  cannot navigate away from the tab being viewed. This change gives submitting the same treatment rather
  than inventing a new mechanism.
- **Results page unchanged**: how the results page uses the fallback query, and whether it should be
  scoped per tab, is out of scope.
- **Search (results page) tabs** are not affected; only autocomplete tabs share one input.
- **Out of scope (follow-up)**: removing the per-tab spelling-correction workaround from the reporting site's Blog and
  Pages tabs once this ships.
- **Submit-time hooks**: plugins configured for the autocomplete are applied to every tab, so today a
  submit-time hook runs once per tab for a single submit. After this change it runs once, for the active
  tab. That is the intended behaviour, but it is observable to integrators, so the PR should call it out.
