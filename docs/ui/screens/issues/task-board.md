# Task board

> **Phase 4 spec, in force.** Canvas artboard `Board`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.board` (`/app/project/:shortcode/board`), from `app/router.js`; query params `query`, `searchId`, `milestone`, `issue`, `rows` |
| Today | `app/templates/app/project/board.hbs` (`AppUi::TaskBoard` → `AppUi::TaskBoard::Milestones`, `AppUi::TaskBoard::MoveIssue`, `Issue::AssigneeSelect`, `Issue::BlockedByTag`; `Issue::IssueDetails` side panel or modal); controller `app/controllers/app/project/board.js`, route `app/routes/app/project/board.js` |
| Page pattern | board, with the issue quick view floating over the right side |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/task-board-desktop.png) | ![Phone](img/task-board-phone.png) |

Tablet: ![Tablet](img/task-board-tablet.png)

## Purpose
Run a milestone: see its issues by status, drag them through the lanes, reassign them, open one in a quick view,
and complete the milestone.

## Regions
1. **Page head.** Title "Task board"; New milestone (primary, plus icon and label, also on phones; ACL `project.create`). The page uses the wide page
   width.
2. **Milestone bar** ([Box](../../components/box.md), no padding):
   1. Milestone [Tabs](../../components/tabs-and-breadcrumb.md) (`AppUi::Tabs`): one tab per open milestone (in
      progress and planned) plus Backlog, each with its issue count. The bar holds only the tabs and the search; progress and Complete milestone are on
      the milestone's spent/estimated line (Region 3). The tabs also stay drop targets (drop a card on a tab to move it
      to that milestone, as today's `drop-zone-area`).
   2. Search: [Search and filters](../../components/search-and-filters.md) (`EzSearch`) with the saved-search picker.
3. **Lanes.** One horizontal scroll area (the page itself does not scroll sideways), 12px gaps, scroll-snap to lane
   starts. Each lane ([Box](../../components/box.md)-like surface, 280px wide, 10px padding):
   - Lane head: status label ([Status](../../components/status-tags-labels-and-priority.md) → `AppUi::StatusLabel`),
     the count, then "New issue in <status>" (`+`, ACL `issue.create`) and "Collapse <status>" (‹).
   - Cards, in today's sort order.
   - While dragging, a 56px dashed accent placeholder marks the drop position.
   - A collapsed lane is 48px wide: an expand button (›) and the label "<status> · <count>" written vertically.
     Collapsed lanes are remembered per user, as today (`collapsedLanes`).
4. **Card** ([Task board card](../../components/task-board-card.md) → `AppUi::TaskBoard::Milestones` card):
   - Row 1: "#N", a red "Blocked" pill when the issue has an open blocker, and the priority icon at the right.
   - Subject: a button, up to three lines, then "…". Click opens the quick view; Ctrl/Cmd-click opens the issue page.
   - Row 3: tags, due date (calendar icon), comment count (when > 0), and at the right the **assignee button**:
     avatar + caret, `aria-label="Assignee: <name>. Change assignee"`.
   - A blocked card has a red edge. A dragged card lifts with a shadow. A saving card shows a loading overlay, as
     today (`isSaving`).
5. **Assignee picker** (popover anchored to the avatar button; `role="dialog"`, "Change assignee"):
   - A search field "Assign to…" (searches people and agents),
   - "Assign to me",
   - the project's people and agents, each with an avatar; the current assignee has a check,
   - a separator, then "Unassigned".
6. **Issue quick view** (overlay): [Issue quick view](../../components/issue-quick-view.md) → `Issue::QuickView`,
   specified in [Issue list → Quick view](issue-list.md#quick-view). Board specifics are under Interactions.

## Data
- As today, two bulk rounds through `services/bulk.js`: round 1 milestones (`in_progress` or `planned`, sorted by
  `dateModified` DESC), backlog issues and project statuses; round 2 the issues of every milestone lane. The
  search query is ANDed into each issue query (`withSearch`).
- Issue `rels` must be belongsTo only (`assignedTo, parentissue, issuetype`). Today's `issueRels` also pulls
  `spent, estimated, comments, files` (hasMany): remove them. Comment counts and time totals come from count fields
  or one batched query per lane with its own limit (see New).
- Milestone progress: `getMilestoneProgress` / `getCompletedIssuesCount`, as today.
- Members for the picker: `projectController.model.members` (people and agents).
- **Live updates** (as today, `hermes.register` in `controllers/app/project/board.js`): `issue.status.changed` moves
  the card, `issue.assignee.changed` swaps the avatar, `issue.created` adds the card, `milestone.created` adds a tab,
  `milestone.completed` refreshes the tabs. The quick view follows the same events for its open issue.

## Interactions
- **Drag a card** to another lane: changes its status (`updateIssue`); drop on a milestone tab: changes its milestone.
  With rows (assignee, type or priority), dropping in another row's cell also sets that field: the status and the
  row's value are saved in one request; Unassigned clears the assignee, No type clears the type (aprom-5522). A drop
  while another is saving is ignored and the card goes back. Add to <status> in a row presets the status and the
  row's value. Drag uses today's sortable setup (`initialize-sortable`, `forceFallback`). On failure the card returns
  to its cell and a toast says why.
- **Move** (keyboard and touch alternative to dragging): today's `AppUi::TaskBoard::MoveIssue` modal. Canvas: "Move
  #N" (`AppUi::Modal @size="sm"`) with Status, Priority, Assigned to, Type and Milestone (searchable). It opens from the card's Move
  button (see Change from today) and from the quick view.
- **Assignee button:** opens the assignee picker; it never opens the issue. Picking saves at once, closes the
  popover, updates the avatar and shows a toast with Undo. Esc closes and returns focus to the button. Opening the
  picker closes any other overlay.
- **Click a card subject:** opens the quick view; the card gets a 2px accent outline and stays selected. URL:
  `?issue=<number>` (existing query param). ↑/↓ in the quick view walk the cards in lane order (top to bottom, lane by
  lane, collapsed lanes skipped).
- **Status change in the quick view:** the card moves to its new lane and stays selected; if the new lane is
  collapsed, the lane count updates and the selection is kept.
- **`+` in a lane head:** opens today's create-issue modal with that status preset.
- **Collapse/expand a lane:** ‹ / ›.
- **Complete milestone:** [Confirm dialog](../../components/confirm-dialog.md) in the default (not danger) tone:
  "Complete <milestone>?", "<n> open issues will move to the next milestone, <next>.", confirm "Complete milestone"
  (`markMilestoneAsComplete`).
- **Rows picker:** an `AppUi::Dropdown` "Rows: <choice>" (`AppUi::TaskBoard::RowsPicker`) in the bar above the lanes, left-aligned above the lane head strip; on phones it is the first item of the status chip bar, fixed while the chips scroll beside it, and its menu opens below. The search row holds only the search. Items None, Assignee, Type and Priority with a check on the current one; the button is primary (highlighted) unless None. Picking regroups every milestone tab at once (no reload, no API call) and sets `?rows=` (none, assignee, type, priority; unknown means none). The choice is also kept per project in the browser (`board-rows:<projectId>`); without `?rows=` the stored choice is used.
- **Milestone tab / search:** switching tabs sets `?milestone=`; searching sets `?query=` / `?searchId=`.

## States
- **Loaded:** as above.
- **Loading:** `AppUi::Skeleton::KanbanBoard` (route `board-loading.hbs`) for the lanes; the milestone bar shows when
  its data is in.
- **Empty milestone:** lanes show with count 0 and "No issues" centred in each lane; the `+` stays.
- **No milestones and no backlog issues:** [Empty state](../../components/empty-error-and-loading.md) "No issues to
  plan yet" with New issue.
- **Error:** the lanes area shows the error state "Couldn't load the board" with Try again. A lane that failed in
  round 2 shows as empty, as today, with a small "Couldn't load this lane · Try again".
- **Read-only** (no `issue.update`): cards don't drag, the assignee button is plain avatar, `+` hidden.
- **Quick view states:** as in [Issue list](issue-list.md#states).

## Phone and tablet
- **≤860px:** the quick view becomes the peek bar and full sheet ([Issue list](issue-list.md#phone-and-tablet)).
  Lanes keep 280px and scroll sideways.
- **≤600px:** each lane is 86% of the viewport wide with mandatory snap, so one lane shows with the next one peeking.
  The Rows picker shows the icon and the short choice name only ("Assignee"), not "Rows: Assignee".
  The milestone tabs are replaced by a Milestone dropdown (`FormFields::FieldRelate`, `relate-simple`) above the search in the same box: one option per milestone plus Backlog, "name (count)", the open one selected; picking one does what a tab click does (`?milestone=`). Dropping a card on a tab is not available (touch uses Move). The spent/estimated line wraps into rows: times; progress bar with % and count; dates and Complete milestone. Drag is
  replaced by Move on touch (long-press starts a drag only if the sortable setup supports it). The assignee picker
  opens as a bottom sheet. Taps are 44px.

## Edge cases
- **Long subject:** clamps to three lines with "…"; full subject in the quick view.
- **Many tags:** tags wrap; the card never grows wider than its lane.
- **Long milestone name in a tab:** cut off with "…", full name in the tooltip.
- **Many cards in a lane:** the lane grows; the page scrolls vertically; lane heads stick while scrolling (today's
  `sticky-lane-headers`).
- **Many lanes:** horizontal scroll inside the lanes area only.
- **No assignee:** the avatar button shows the empty avatar and "Unassigned" in its label.
- **Card moved by someone else while open in the quick view:** it moves lanes and stays selected.
- **Card filtered out after an edit:** it leaves the board after the save; the quick view stays open.

## Change from today
Built in aprom-5152.
- The side panel / phone modal (`Issue::IssueDetails` with the collapse-board divider) is now the floating `Issue::QuickView`; the board no longer shrinks when an issue opens and the divider is gone.
- The page head holds the title and New milestone (primary, `project.create`; opens the create-milestone dialog, which the task board renders); the milestone bar is a `Box` with `AppUi::Tabs` (counts) and the search. The open milestone's progress bar (180px, [Progress](../../components/stat-tile-progress-chart.md)), %, closed/total Issues, dates and a small Complete milestone button sit at the right of the spent/estimated line (hidden for Backlog). Phones (≤600px): the tabs give way to the Milestone dropdown (as before aprom-5152, now a `FormFields::FieldRelate`), built in aprom-5267; tablet and desktop keep the tabs.
- Complete milestone confirms in the default tone: "<n> open issues will move to the next milestone." (the next milestone's name is not shown: the board does not know which one the server picks).
- Card: priority shows icon only; the subject is a button (Ctrl/Cmd-click opens the issue page); a blocked card has a red edge; the card open in the quick view stays outlined.
- Classes follow the naming convention (`.task-board__*`, `.task-card__*`); the drag hooks the modifiers use are the same names.
- **Kept gap:** the Move button on the card (`issue-card-move`).
- **Kept gap:** the parent reference, estimated/spent, time-left chip, type badge, info tag and file count on the card. The milestone's spent/estimated totals stay in a line under the milestone bar.
- **Kept gap:** New milestone is in the page head, not at the end of the tabs.
- **Kept gap:** the issue type's colour on the card (`laneitem-color`).
- Lane heads stay a sticky strip above the lanes (today's `sticky-lane-headers`), 28rem wide; the 48px vertical strip for a collapsed lane is built, but the collapsed head keeps today's behaviour for dropping (lane peek).
- Scroll snapping to lane starts is on phones only: on desktop a proximity snap fought programmatic and keyboard scrolling.
- `Issue::AssigneeSelect @compact` stays: the assignee picker with search, Assign to me and Unassigned is a new issue.

## New (needs its own issue)
- Assignee picker with search, Assign to me and Unassigned: not in the app today.
- Collapsed lane as a 48px vertical strip: today a collapsed lane narrows but keeps its head layout.
- Comment counts and time totals on cards without hasMany `rels`: needs count fields from Gaia or batched queries.
- `Issue::QuickView` (shared with the issue list and gantt).
