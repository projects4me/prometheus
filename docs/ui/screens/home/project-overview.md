# Project overview

> **Phase 4 spec, in force.** Canvas artboard `Main`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.index` (`/app/project/:shortcode`): from `app/router.js` (implicit index of `app.project`) |
| Today | `app/templates/app/project/index.hbs` (+ `Project::Milestones`, `ChartIssueratio`, `ChartEstimatedspent`, `AppUi::Timeline`, `AppUi::Pager`, `AppUi::EmptyState`, `AppUi::Modal`); wrapper `app/templates/app/project.hbs`; loading `index-loading.hbs` |
| Page pattern | detail (main column + side column) |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/project-overview-desktop.png) | ![Phone](img/project-overview-phone.png) |

## Purpose
See how a project is doing (issues, milestones, time, people, recent activity) and manage its milestones and
members.

## Regions
1. **Page head**: the project tile, name and short code (as a code tag). On the right: "Edit" (edit icon, to
   `app.projects.edit`; needs `project.update`) and the primary "New issue" (to `app.project.issue.create`; needs
   `issue.create`).
2. **Stat tiles**, four ([Stat tile, progress, chart](../../components/stat-tile-progress-chart.md) →
   `.info-box`): Open issues ("N due this week"), Done this month ("+N%"), Overdue ("needs attention") and Spent
   ("of N estimated").
3. **Main column**:
   1. **Milestones** ([Box](../../components/box.md), primary, no padding).
      - Header tools: an Active / All [segmented control](../../components/button-group-and-segmented-control.md)
        and a "New milestone" icon button.
      - Body: one row per milestone
        ([Milestone overview](../../components/key-value-list-timeline-accordion-milestone.md) →
        `AppUi::MilestoneOverview`): name, progress, spent / estimated, dates and status.
      - Footer: `AppUi::Pager` when there is more than one page.
   2. **Latest issues** (primary). [Data table](../../components/data-table.md) (`AppUi::DataTable`) with #,
      Subject (link), Status and Assignee (`AppUi::UserChip`). Footer link: "View all issues".
   3. **Activity**: `AppUi::Timeline` grouped by day.
4. **Side column**:
   1. **About** (info) ([Key–value list](../../components/key-value-list-timeline-accordion-milestone.md) → `.kv`):
      - Project manager (user chip).
      - Duration (start – end).
      - Workspace (a link to `app.workspace`).
      - Active milestone.
      - Short code.
      - Description.
      - Vision.
      - Scope.
   2. **Open issues by status**: the donut (`Charts::OpenClosedChart`) and a list of status labels with counts.
   3. **Members** (warning). The member count is in the header. Each row is a user chip and a remove (×) button;
      the header has an "Add member" [dotted add button](../../components/dotted-add-button.md)
      (`AppUi::DottedAddButton`).
   4. **Latest threads**: a [Quick list](../../components/quick-list.md) (`QuickList` embedded) with subject,
      "N comments · time" and the starter's avatar. Footer link: "View all threads".
   5. **Estimated vs spent** (success): one row per milestone with "spent / estimated" and a bar. The bar is
      danger when over 100%. It has today's milestone filter (`FormFields::FieldRelate`) in the box header.
5. **Overlays**:
   - **New milestone** ([Modal](../../components/modal.md) → `AppUi::Modal`):
     - Name (required).
     - Type.
     - Status.
     - Start date and End date.
     - Description.

     The same modal edits a milestone (title "Edit milestone").
   - **Add members** (`AppUi::Modal` `sm`): People (`FormFields::FieldRelateMulti` of users). Button: Add.
   - **Remove member** ([Confirm dialog](../../components/confirm-dialog.md)): "Remove \<name\> from \<project\>?"
     with today's **Reassign issues to** field (`FormFields::FieldRelate`, validated as `memberDelete`). Button:
     Remove.

## Data
Keep today's single `bulk.query` in `routes/app/project/index.js`:
- `project`: `rels: 'members,createdBy,memberships,manager,workspace'`.
- `milestone`: light fields, for the chart filter. The Milestones box pages its own query.
- `activity`: related to the project, newest first.
- `issue`: `rels: 'estimated,spent,project'`, newest modified first.
- `conversationroom`: limit 5, newest modified first.

A failed item leaves only its box empty or in error; a failed project is the page error. Derive the tiles from
the loaded issues where the data exists:
- Open issues: issues not in a closed status.
- Overdue: `endDate` before today and not closed.
- Spent: the sum of `spent`, against the sum of `estimated`.
- Done this month needs a closed date (see New).

The donut uses the same issues. The milestones box keeps its own paged query (`milestonesOffset`,
`milestonesPageSize`, `hasNextMilestones`). The URL param `s_id` stays.

## Interactions
- **Milestones**:
  - Active / All filters the box query by status.
  - "New milestone" opens the modal. Clicking a milestone's edit control opens it filled (today's
    `editMilestone`).
  - Pager ‹ ›.
  - A milestone name links to the issue list filtered by that milestone, as today's `Project::Milestones`.
- **Latest issues**: a subject opens `app.project.issue.page`. "View all issues" goes to
  `app.project.issue.index`.
- **Members**:
  - "Add member" opens the modal (needs `membership.create`).
  - × opens the remove confirm (needs `membership.delete`). Reassigning is optional, as today.
  - A name opens `app.user.page`.
- **Latest threads**: a row opens `app.project.conversation.page`. "View all threads" goes to
  `app.project.conversation`.
- **Estimated vs spent**: the milestone filter limits the rows.
- Saves in the modals: busy button, then a success [Toast](../../components/toast.md), and only the affected box
  reloads.

## States
- **Loaded**: as in the image.
- **Loading**: `AppUi::Skeleton::ProjectDashboard` (tiles plus box skeletons).
- **Empty, per box** ([Empty, error and loading](../../components/empty-error-and-loading.md)):
  - Milestones: "No milestones yet. Plan the first one." with "New milestone".
  - Latest issues: "No issues yet." with "New issue".
  - Members: today's `noMembers` text.
  - Latest threads: today's `noLatestConversations` text.
  - Estimated vs spent: today's `noIssuesForEstimatedSpent` text.
  - Activity: "No activity yet."
- **Error, per box**: "Couldn't load \<box\>" with Retry (today's milestones error and retry, extended to each box).
- **Project error or not found**: the [Page not found](../shell/not-found.md) page.

## Phone and tablet
- **≤ 1180px**: the side column drops under the main column, in the order About, Members, Open issues by status,
  Latest threads, Estimated vs spent.
- **≤ 600px (phones)**: the boxes become one column in the order About, Members, Milestones, Latest issues,
  Open issues by status, Latest threads, Estimated vs spent, Activity (CSS `order`; the markup, and so focus and
  screen-reader order, stay as on desktop and differ from the visual order on phones). The head and tiles stay above.
- **≤ 900px**: the tiles go two by two.
- **≤ 860px**:
  - Tables stack.
  - The page-head actions wrap under the title, with "New issue" on the right.
  - Modals become bottom sheets ([Large modal and bottom sheet](../../components/large-modal-and-bottom-sheet.md)).
- Taps are 44px, including the member × button.

## Edge cases
- **Long project name**: the page head wraps. The tile and code stay on the first line.
- **Long vision, description or scope text**: wraps anywhere. Past 6 lines it collapses with "Show more".
- **Many members**: the list shows 8, then "Show all N".
- **Over-budget milestones**: the danger bar, with the number still shown.
- **Large numbers**: thousands separators; they never truncate.
- **No workspace**: hide the Workspace row (as today's check on `model.workspace.id`).
- **Workspace without `workspace.read`**: the name as plain text, as today.
- **Permissions**: buttons and modals follow their ACL contexts as today.

## Change from today
- The project-name link and breadcrumb in `templates/app/project.hbs` go. The shell header names the project, and
  this page gets a page head with Edit and New issue. Today's rule "project pages have no title" changes for this
  page.
- The record box with its facts as `<h4>` headings becomes the About key–value box.
- Today's info boxes (Team size, Open issues, Closed issues) become the four tiles. Team size moves to the
  Members box count, and closed issues to the donut.
- The issue ratio chart (`ChartIssueratio`) becomes "Open issues by status" (`Charts::OpenClosedChart` plus
  counts).
- "Latest conversations" is renamed "Latest threads".
- **Gap**: the canvas About box has no Workspace, Description or Scope rows. All three stay.
- **Gap**: the canvas New milestone modal has no **Type** or **Status** field. Both exist today and stay.
- **Gap**: the canvas remove-member confirm says issues stay assigned. Today's **Reassign issues** field stays in
  the confirm.
- **Gap**: the canvas Estimated vs spent box has no milestone filter. Today's filter stays.
- **Gap**: milestone editing and the milestones pager aren't drawn. Both stay.

**Built in aprom-5156** (what the screen does now, where it differs from the spec above):
- The page head, the tiles, the Milestones, Latest issues and Activity boxes, and the side column in the spec's order
  are built from `AppUi::PageHead`, `AppUi::StatTile`, `AppUi::Box`, `AppUi::DataTable`, `AppUi::UserChip`,
  `AppUi::EmptyState`, `AppUi::ErrorState`, `AppUi::Callout` and `Charts::OpenClosedChart`.
- The tiles are Open issues, Overdue, Closed issues and Spent ("of N h estimated"). "Done this month" and "N due this
  week" wait for their own issues, so Closed issues takes the fourth place.
- The milestone rows (`Project::Milestones`) show name, status, progress, dates and issue counts. Spent / estimated
  per milestone needs the milestone overview call per row and is left for the `AppUi::MilestoneOverview` issue.
  There is no Active / All control (new).
- The estimated-vs-spent milestone filter sits in the box body, above the chart, not in the header.
- The remove-member and add-member dialogs are still `AppUi::Modal` (the confirm dialog is not used yet).
- The project layout (`project.hbs`) no longer draws a header; its project-name link is gone.
- Loading uses `AppUi::Skeleton::ProjectOverview`; `ProjectDashboard` stays for the workspace page.

## New (needs its own issue)
- **"Done this month" tile with trend**: not in the app today. It needs a closed date per issue, or a Gaia
  aggregate.
- **"N due this week"** under Open issues: derivable from loaded issues; no contract change. It is still new UI.
- **Milestones Active / All filter**: not in the app today (the box lists all). A status clause on the box
  query.
- **Member roles** (Manager, Developer, Agent labels and a Role field in Add members): not in the app today.
  `membership` has no role field. Manager can be shown from `project.projectManager`; anything else is a Gaia
  contract change.
- **Latest threads comment counts**: today they are loaded per room on the Threads screen
  (`conversationroomcount`). Showing them here is an extra query.
