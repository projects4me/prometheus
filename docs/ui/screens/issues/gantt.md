# Gantt

> **Phase 4 spec, in force.** Canvas artboard `Gantt`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.gantt` (`/app/project/:shortcode/gantt`), from `app/router.js`; query params `query`, `searchId`, `issue` |
| Today | `app/templates/app/project/gantt.hbs`: `AppUi::GanttChart` (`gantt-chart/` children: `GanttBar`, `GanttRow`, `TaskRow`, `TimelineHeader`, `DependencyLayer`, `IssueList`, `IssueDetailsPanel`, `SelectionBar`, `Issue::Tooltip`, `GridResizer`), `SavedSearch::CompactBar`, `AppUi::GanttChart::LinkTypePicker`, `Issue::LinkIssueModal`, `AppUi::GanttChart::EditSheet`; controller `app/controllers/app/project/gantt.js`, route `app/routes/app/project/gantt.js` |
| Page pattern | timeline, with the issue quick view floating over the right side |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/gantt-desktop.png) | ![Phone](img/gantt-phone.png) |

Tablet: ![Tablet](img/gantt-tablet.png)

## Purpose
Plan milestones and issues on a timeline: move and resize bars, link issues so blockers are visible, and catch an
issue that starts before its blocker ends.

## Regions
1. **Page head.** Title "Gantt"; New milestone ([Button](../../components/button.md), target icon) and New issue
   (primary). Wide page width.
2. **Gantt box** ([Box](../../components/box.md), no padding). Top to bottom:
   1. **Toolbar row:** scale [Segmented control](../../components/button-group-and-segmented-control.md) Days /
      Weeks / Months; Today; Zoom out; Zoom in; Link issues (link icon). Right side: Other projects and Weekends
      [Switches](../../components/date-checkbox-switch-upload-search.md) (`FormFields::FieldSwitch @size="sm"`).
   2. **Legend row** (muted, 12px): a solid line "Blocks", a dashed line "Relates to", a red line "Starts before its
      blocker ends", a warning icon "needs attention".
   3. **Timeline / List switch** (only at ≤860px): segmented control.
   4. **Search:** `SavedSearch::CompactBar` / [Search and filters](../../components/search-and-filters.md) with the
      saved-search picker (canvas query `milestone = aga-ui-loading`).
   5. **Chart:** a two-column grid.
      - **Left grid** (340px, right border). Header row "Milestone / issue" (11px uppercase). Rows 40px high:
        - milestone row: collapse chevron and the milestone name, bold, on the alternate surface;
        - issue row: assignee avatar (xs), "#N subject" as a button that opens the quick view (one line, "…",
          full text in the tooltip), and an "Edit dates" pencil icon button.
      - **Timeline** (scrolls sideways on its own): a 40px date header (one column per day at Days, 100px wide;
        weekend columns on the alternate surface when Weekends is on); one 40px row per grid row; a 2px accent
        "Today" line across all rows.
      - **Bars** ([Gantt bar](../../components/gantt-bar.md) → `AppUi::GanttChart::GanttBar`), 7px from the row
        top. Kinds: milestone (plum), in progress, late (danger), new, done; a darker fill shows progress (0–100%).
        The label "#N subject" sits inside; a bar too short for its label is drawn as a short pill and the label
        goes to its right, cut off at the row end with a tooltip. The whole bar is a button ("Open #N subject") that
        opens the quick view.
      - **Link handle:** a 10px circle (surface fill, 2px accent ring) centred on the right end of the bar, shown on
        hover, focus and for the selected bar. Dragging from it draws the link.
      - **Conflict marker:** a danger warning icon just left of the bar's start, tooltip "Starts before its blocker
        #N ends".
      - **Dependency lines** (`AppUi::GanttChart::DependencyLayer`): see "Dependency lines" below.
3. **Issue quick view** (overlay): [Issue quick view](../../components/issue-quick-view.md) → `Issue::QuickView`,
   specified in [Issue list → Quick view](issue-list.md#quick-view). It replaces
   `AppUi::GanttChart::IssueDetailsPanel`.

### Dependency lines
Drawn in one SVG layer over the timeline (no pointer events except on the line itself for its menu), above the rows
and below the link handles.

- **From / to:** a line starts at the right end of the source bar, at the row's vertical centre, and ends at the left
  end of the target bar, at its row's centre. "A blocks B" draws from A to B.
- **Routing** (orthogonal elbows; today's `utils/gantt/elbow-path.js`). With `x1, y1` the start and `x2, y2` the end:
  - if the target starts at least 24px to the right (`x2 ≥ x1 + 24`): right 12px, vertical to `y2`, horizontal to
    `x2 − 2`;
  - otherwise (target starts before or just after the source ends): right 12px, vertical to a point 20px short of
    the target row (`y2 − 20` when the target is below, `y2 + 20` when above), horizontal back to `x2 − 12`, vertical
    to `y2`, horizontal to `x2 − 2`.
- **Styles** (stroke 1.6px, no fill):
  - Blocks: solid, muted colour, with an arrowhead at the target (a 7 × 8px triangle pointing right, tip at the bar's
    start).
  - Relates to: dashed (4px dash, 3px gap) in the strong border colour, **no arrowhead**.
  - Splits into: today's plum line and plum arrowhead (kept; see Gap).
  - Conflict (target starts before its blocker ends): danger colour, 2px, danger arrowhead.
- **Selected issue:** while an issue is open in the quick view, its lines thicken to 2.6px and every other line drops
  to 20% opacity, so its chain stands out. Its bar gets a 2px accent outline and its left-grid row the accent-soft
  background.
- A line has today's context menu (right-click or long-press): Delete link (`onDeleteLink`).

## Data
- As today (`routes/app/project/gantt.js`): milestones, then issues per milestone with belongsTo rels only
  (`assignedTo, modifiedBy, parentissue, issuetype, issuestatus, reportedBy, ownedBy`); time logs from their own
  query with `TIMELOG_LIMIT`; links through `services/issue-relations.js`; `timelineStart` / `timelineEnd` and the
  planned schedule from the controller.
- Scale, Other projects and Weekends are remembered per user under the one documented key, as today; phones open on
  Days around today.
- **Live updates** (as today, `hermes.register` in `controllers/app/project/gantt.js`): `issue.dates.changed` moves
  the bar, `issue.dependency.created` / `issue.dependency.deleted` add or remove lines, `issue.assignee.changed`,
  `issue.created`. The quick view follows the open issue's events.

## Interactions
- **Click a bar or a left-grid subject:** opens the quick view (`?issue=<number>`, existing param). Ctrl/Cmd-click
  opens the issue page. ↑/↓ in the quick view walk the issues in row order (milestones skipped). If the panel would
  cover the selected bar, the timeline scrolls it into view.
- **Drag a bar:** moves both dates; **drag a bar end:** resizes (`onIssueDragEnd`, `onIssueResizeEnd` →
  `updateIssueDates`). After the drop, lines re-route and new conflicts are flagged at once. A toast with Undo
  confirms the change.
- **Draw a link:** drag from a bar's link handle to another bar. A preview line follows the pointer. On drop the
  **link type picker** opens at the drop point (`AppUi::GanttChart::LinkTypePicker`), titled "Link #A to #B", with
  one radio per relation: "#A blocks #B", "#A is blocked by #B", "#A splits into #B", "Relates to" (canvas also shows
  "Duplicates", see New). Choosing saves the link (`saveLink`); Esc or clicking outside cancels. If the chosen
  relation creates a conflict, a warning callout in the picker says so before saving ("#B starts on 1 Dec, before #A
  ends on 3 Dec. Blocking it will flag the conflict until one of them moves."), and the confirm reads Link.
- **Link issues button:** opens the same picker as a [Modal](../../components/modal.md) (`sm`) with the hint "Drag
  from a bar's handle to another bar, then pick how they relate." For the selected issue it opens today's
  `Issue::LinkIssueModal` (search and pick the other issue).
- **Edit dates** (pencil in the left grid): opens the **Edit dates · #N** modal (`AppUi::Modal @size="sm"`; on phones
  today's `AppUi::GanttChart::EditSheet`, built on `Issue::EditSheet`, as a [bottom sheet](../../components/large-modal-and-bottom-sheet.md)):
  Start date and End date (`FormFields::FieldDate`), a warning callout when moving the end date moves dependent
  issues ("Moving the end date also moves #N, which is blocked by this issue."), a "Blocked by" list with Remove
  blocker (×) per row, and Save dates.
- **Scale / Today / Zoom:** scale changes the column width unit; Today scrolls the today line into view; zoom
  steps the column width within the scale.
- **Collapse a milestone:** chevron in its row (`onToggleMilestone`).
- **Switches:** Other projects shows other projects' issues linked to this one (today's "other project" swatch);
  Weekends shades weekend columns.

## States
- **Loaded:** as above.
- **Loading:** `AppUi::Skeleton::Gantt` (route `gantt-loading.hbs`); inside the box after a search, list skeleton
  rows.
- **Empty:** [Empty state](../../components/empty-error-and-loading.md) "Nothing to plan", "No milestones or issues
  with dates yet. Add start and end dates to see them here.", with New milestone.
- **Issues without dates:** listed in the left grid with no bar and a muted "No dates" in place of the bar; Edit
  dates sets them.
- **Error:** "Couldn't load the timeline" with Try again.
- **Read-only** (no `issue.update`): bars don't drag or resize, no link handles, no Edit dates.
- **Quick view states:** as in [Issue list](issue-list.md#states). Changing Start/End in the quick view moves the bar
  and flags new conflicts.

## Phone and tablet
- **≤860px:** the Timeline / List switch appears and the chart becomes one column: Timeline shows only the timeline
  (no left grid; labels stay in the bars), List shows only the left grid (today's `AppUi::GanttChart::IssueList`).
  The toolbar wraps onto two rows; the legend wraps.
- **Toolbar alignment (aprom-5569):** on desktop every top-bar control (search, scale, Today, links select, the two
  checkboxes, the legend info icon) is 36px high on one centre line; wrapped rows break between groups and each row
  stays centred. On phones the tabs row is one flex row: Timeline / List at 36px on the left, the ⋮ options trigger a
  36px square on the right. The Timeline tab's scale row shows H / D / W / M (full name in the tooltip and
  aria-label), then Today, with the visible range right-aligned. 36px is the approved exception to the 44px tap rule
  (as in the search toolbar, aprom-5532).
- The quick view becomes the peek bar and full sheet.
- **≤600px:** the timeline opens on Days around today; one finger scrolls sideways (today's swipe hint stays); drag
  to move a bar starts on long-press; Edit dates opens as a bottom sheet. Taps are 44px.

## Edge cases
- **Long subject:** "…" in the left grid and in bars, full text in the tooltip and the quick view.
- **Bar shorter than its label:** label outside to the right (see Regions).
- **Many crossing lines:** lines never hide bars (bars draw above lines' start/end segments); selecting an issue fades
  the rest.
- **Link to an issue in a collapsed milestone or out of range:** the line ends at the milestone row or the timeline
  edge with an arrow pointing off-screen.
- **Circular blocks:** the server refuses; the picker shows its message and nothing is saved.
- **Long milestone name:** "…" in the grid; the milestone bar's label behaves like any bar's.

## Change from today
- **Done (aprom-5153):** the page head (title and New issue; New milestone has no create route yet), `AppUi::Button` for the toolbar, tabs and row actions, `AppUi::Tag` for milestone state and conflict flags, `AppUi::Box` in the edit modal and the link modal, no legacy `btn`, `box`, `label`, `text-*` or `nav-tabs` class in the gantt templates, tokens for borders and shadows. Still to do: the toolbar rebuild (View dropdown, Zoom, Link issues), the legend row and the left-grid reduction.
- The quick view (`IssueDetailsPanel` wrapping `Issue::IssueDetails` with a collapse divider) becomes the floating
  `Issue::QuickView`.
- The link-type filter (`FormFields::FieldRelateMulti` "Links") and the legend info button become a plain legend row.
- The left grid drops to one column (avatar + "#N subject" + Edit dates).
- **Gap:** the Hours scale (`HOURS_SCALE`, the working-time axis) is not on the canvas. Keep it in the segmented
  control.
- **Gap:** the left grid's Who, Start, End, Estimate and Planned start columns (and the `GridResizer`) are not on the
  canvas. Keep them as optional columns that the grid resizer reveals.
- **Gap:** the link-type filter (show/hide Blocks, Splits, Relates) and the Bar labels option are not on the canvas.
  Keep them (in a "View" dropdown on the toolbar, as the phone options menu does today).
- **Gap:** "Splits into" is missing from the canvas legend and link picker; the app supports it
  (`RELATIONS` in `link-type-picker.js`). Keep it, with its plum line.
- **Gap:** the "other project" swatch in the legend is not on the canvas. Keep it.
- **Gap:** the selection bar (`AppUi::GanttChart::SelectionBar`: summary, conflict, Edit, Link, Details) and the
  footer hints and summary are not on the canvas. Keep the footer summary; the quick view may replace the selection
  bar once it offers Edit dates and Link.

## New (needs its own issue)
- Zoom in / zoom out within a scale: not in the app today.
- "Is blocked by" as a picker option: the picker offers blocks / splits into / relates today (the reverse direction
  exists in `issue-relations.js` as `blockedBy`, so this is UI only).
- "Duplicates" relation: not in the app today; needs a Gaia link type.
- Link issues toolbar button and the link picker as a modal: not in the app today (links are drawn or added from the
  selection bar).
- Conflict warning icon next to the bar and the conflict callout in the picker: today conflicts show as red lines
  and in the selection bar only.
- Dependency-chain highlight while an issue is open in the quick view: today the active line is highlighted only on
  hover.
