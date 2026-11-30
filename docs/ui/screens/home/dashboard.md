# Dashboard

> **Phase 4 spec, in force.** Canvas artboard `Dashboard`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.index` (`/app`): from `app/router.js` |
| Today | `app/templates/app/index.hbs` → `Widgets` (`components/widgets.hbs`) with `Widgets::RecentIssues`, `Widgets::ActiveMilestones`, `Widgets::WeeklyActivities`, `Widgets::WeeklyConversations`, `Widgets::WeeklyIssueTimelogs`; loading `app/templates/app/index-loading.hbs` |
| Page pattern | dashboard grid |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/dashboard-desktop.png) | ![Phone](img/dashboard-phone.png) |

## Purpose
See what needs attention across your projects this week: your issues, your time, conversations, milestones and
activity.

## Regions
1. **Page head**: "Good afternoon, \<first name\>" (the greeting follows the user's local time), the subtitle
   "Here's what changed while you were away.", and a "Customize" button (sliders icon) on the right.
2. **Stat tiles**, a row of four ([Stat tile, progress, chart](../../components/stat-tile-progress-chart.md) →
   `.info-box`): Assigned to me (with "N due this week"), Spent this week ("of 40h"), Overdue ("needs attention",
   danger) and Reviews waiting ("In Review", ok).
3. **Grid of four boxes** (two columns). Each is a [Box](../../components/box.md) (`AppUi::Box`) with a coloured top
   edge (`variant`):
   1. **Recent issues** (primary).
      - Header tools: an Assigned / Created / Watching
        [segmented control](../../components/button-group-and-segmented-control.md) and Refresh.
      - Top bar: [List toolbar](../../components/list-toolbar-and-pager.md) (`AppUi::ListToolbar`) with a search
        field (`FormFields::FieldSearch`, "Search recent issues").
      - Body: [Data table](../../components/data-table.md) (`AppUi::DataTable`) with columns #, Subject (a link),
        Status (`AppUi::StatusLabel`), Project (code), Start and End. Subject and End are sortable.
      - Footer link: "View all issues".
   2. **My time this week** (danger).
      - Header tools: Refresh, then ‹ "23–29 Nov" › week navigation.
      - Body: a table with Issue, Spent (right-aligned) and Estimated.
      - Footer: "**31h** spent of 40h".
   3. **Conversations this week** (info). Week tools as above. Body:
      [Accordion](../../components/key-value-list-timeline-accordion-milestone.md) (`AppUi::Accordion`), one row
      per issue or thread. The open row shows the latest comment.
   4. **Active milestones** (success). Refresh in the header and the toolbar search "Search milestones". Body: a
      table with Milestone (link), Project, Status and Progress (`.progress`).
4. **Activity this week** (default, full width). Week tools. Body: `AppUi::Timeline` grouped by day (Today,
   Yesterday, …). Each entry has an icon, a sentence and a time.

## Data
Keep today's loading. `routes/app/index.js` reads the widget settings from the `Dashboard` view metadata
(`views.Dashboard.widgets`) and sends **one `bulk.query`**: the system issue statuses plus each widget's first
load.
- Recent issues: `issue`, `((Issue.projectId CONTAINS MY_PROJECTS) AND (Issue.dateModified <: NOW))`,
  `rels: 'project'`, `limit: 5`, with lazy loading for more.
- Active milestones: `milestone`, `((Milestone.projectId CONTAINS MY_PROJECTS) AND (Milestone.status :
  in_progress))`, `rels: 'project'`, `limit: 5`.
- Activity: `activity` between `WEEK_START` and `WEEK_END`, related to issue or project, `rels: 'project,issue'`.
- Time: `issue` overlapping the week, `rels: 'spent,estimated'` (the widget sums them).
- Conversations: the `weeklyConversations` setting as today.

Week navigation reloads only that box with the new `WEEK_START` / `WEEK_END`. Refresh reloads only its box. The
stat tiles and the Created / Watching filters need new queries (see New). There are no live updates today; none
are added.

## Interactions
- **Recent issues**:
  - The segmented control switches the filter. Assigned maps to today's "Assigned to me" filter callback.
  - Search filters the rows (today's `searchFields`).
  - Clicking a subject opens `app.project.issue.page` with `(shortCode, issueNumber)`.
  - Sorting and lazy "load more" as today's `AppUi::Table`.
- **Week boxes**: ‹ › move one week. The range label always shows the shown week, and Refresh keeps the shown
  week.
- **Activity and milestone rows** link to the issue, project overview or milestone.
- **"Customize"** opens a modal to choose and order the widgets (see New). Hide it until that exists.
- **"View all issues"** goes to `app.project.issue.index` for the tracked project. Without a tracked project it
  opens the project switcher.

## States
- **Loaded**: as in the image.
- **Loading**: page skeleton `AppUi::Skeleton::WidgetGrid`. The tiles render as four skeleton cards, and each
  box shows skeleton rows of its own kind.
- **Empty, per box** ([Empty, error and loading](../../components/empty-error-and-loading.md)):
  - Recent issues: "No issues assigned to you. Pick one from the board." with an "Open task board" button.
  - Time: "No time logged this week."
  - Conversations: "No conversations this week."
  - Milestones: "No active milestones."
  - Activity: "No activity this week."
- **Error, per box**: "Couldn't load \<box\>" with Retry. One failed bulk item leaves only that box in error, as
  today.
- **No projects**: keep today's welcome block instead of the grid.
  - Logo and "Welcome to Projects4Me".
  - With `project.create`: "Create a project" as a primary button to `app.projects.create`.
  - Without it: "Ask \<creator\> to add you to a project", linking `app.user.page`.
- **Timezone banner** can float over the top of this page ([Header and navigation](../shell/shell.md)).

## Phone and tablet
- **≤ 1180px**: the grid becomes one column, in the order Recent issues, Time, Conversations, Milestones, then
  Activity.
- **≤ 900px**: the tiles go two by two.
- **≤ 860px**: tables stack (`DataTable` stackable). The subject spans the row, End sits right, and the
  optional columns (#, Project, Start) are hidden. The week tools stay in the box header and wrap under the
  title.
- "Customize" stays in the page head. Tap targets are 44px.

## Edge cases
- **Long first name**: the greeting wraps; it never truncates.
- **Large numbers** in tiles and totals: use thousands separators. Numbers never truncate; the tile grows in
  height.
- **Long subjects and comment text**: subjects cut off at two lines in tables. Accordion text wraps anywhere,
  and URLs break.
- **Weeks**: the week starts on the user's locale week start, as today's `WEEK_START`.
- **Many conversations or activities**: each box scrolls in pages (today's `Pagination`), never as one long box.

## Change from today
- The two fixed columns of five widgets become the page head, the tiles, a 2×2 grid and full-width Activity.
- Widgets keep their data and behaviour. They move from `AppUi::Table` / custom markup to `AppUi::Box`,
  `AppUi::DataTable` and `AppUi::ListToolbar`.
- Today's empty `content-header` goes. The page gets a title row (the greeting).
- **Gap**: today's Recent issues filter "In Progress" (`views.app.widgets.recentIssues.filters.inProgressIssues`)
  is not in the segmented control. Keep it as a fourth segment, or as a status filter in the toolbar.
- **Gap**: the canvas draws no "no projects" welcome state. Keep today's (see States).

**Done in aprom-5158** (the rebuild of the screen on the Phase 4 components):
- `app/templates/app/index.hbs` has `AppUi::PageHead` with the greeting and subtitle, then `Widgets`, a CSS grid
  (two columns, one up to 1180px) with the boxes in the order Recent issues, Time, Conversations, Milestones and
  the full-width Activity. The no-projects welcome block stays.
- Every widget is an `AppUi::Box` (variants primary, danger, info, success, default). `AppUi::Table` is now a Box with
  an `AppUi::ListToolbar` search (`FormFields::FieldSearch`) and an `AppUi::DataTable`, and keeps its filter menu,
  refresh, lazy loading and paging. Recent issues keeps the In Progress filter in the filter menu.
- Styles: the `!important` in `styles/components/widgets.scss` is gone, and so are the `.widgets-container`,
  `.table-container` and `.search-container` styles.
- Last uses removed by this change (the classes themselves stay in `compat-classes.mjs` / `legacy/`):
  `.widgets-container`, `.widget`, `.table-container`, `.search-container`, and the `.box.box-primary` markup of the
  five widgets.
- Not done (needs the New items below): the tiles, the Created / Watching segments and Customize; sortable
  Subject and End; the per-box error state with Retry; the skeleton keeps `AppUi::Skeleton::WidgetGrid`.

## New (needs its own issue)
- **Greeting and subtitle**: new copy only; no data.
- **Stat tiles** (Assigned to me with due this week, Spent this week of target, Overdue, Reviews waiting): not in
  the app today. They need count queries or a Gaia aggregate. "of 40h" needs a weekly capacity per user, which
  doesn't exist; drop the target until it does.
- **Recent issues Created / Watching filters**: not in the app today. They are queries on `createdUser` and
  `issuewatcher`.
- **Customize**: not in the app today. The `dashboard` model has a `widgets` attribute, but there is no UI to
  edit it. Choosing and ordering widgets is a new feature.
- **"My time" footer total against a target**: same capacity question as the tile.
