# Issue list

> **Phase 4 spec, in force.** Canvas artboard `Issues`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.issue.index` (`/app/project/:shortcode/issue`), from `app/router.js` |
| Today | `app/templates/app/project/issue/index.hbs` (`EzSearch`, hand-built table, `Issue::IssueDetails` side panel, export and mass-update `AppUi::Modal`s); route `app/routes/app/project/issue/index.js`, controller `app/controllers/app/project/issue/index.js` |
| Page pattern | list, with the issue quick view floating over the right side |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/issue-list-desktop.png) | ![Phone](img/issue-list-phone.png) |

Tablet: ![Tablet](img/issue-list-tablet.png)

## Purpose
Find issues in the project, filter and group them, act on several at once, and open one in a quick view without
leaving the list.

## Regions
1. **Page head.** Title "Issues"; actions on the right: Export ([Button](../../components/button.md) →
   `AppUi::Button`; at ≤600px it moves into a ⋮ Dropdown (`AppUi::Dropdown`) next to New issue) and New issue (primary, links to `app.project.issue.create`).
2. **List box.** One full-width [Box](../../components/box.md) (`AppUi::Box`, `@variant="primary"`, `@noPadding`).
   Inside, top to bottom:
   1. **Saved view tabs.** [Tabs](../../components/tabs-and-breadcrumb.md) (`AppUi::Tabs`), one tab per saved search
      with its count (canvas: All open, Assigned to me, In review, This milestone). A `+` tool at the right end opens
      the **Save view** modal.
   2. **Search.** [Search and filters](../../components/search-and-filters.md) (`EzSearch`): saved-search picker,
      the query line, Filter, Search; applied conditions show below as removable filter chips, then "Add filter".
   3. **List toolbar.** [List toolbar and pager](../../components/list-toolbar-and-pager.md)
      (`AppUi::ListToolbar`): Select (enters bulk mode), "Group: Status" dropdown
      ([Dropdown](../../components/dropdown.md)), a Columns icon button, and the `AppUi::Pager` ("1–7 of 64", prev,
      next). In bulk mode the toolbar is replaced by the selection bar: "N selected" plus Move, Assign, Milestone and
      Delete (danger).
   4. **Table.** [Data table](../../components/data-table.md) (`AppUi::DataTable`, `@selectable`, `@groupKey` =
      status, collapsible groups with counts). Columns:
      - Subject (`main`, sortable): issue number above the subject; the subject is a button that opens the quick
        view. A second line shows tags ([Tag](../../components/status-tags-labels-and-priority.md) →
        `AppUi::Tag`) and the comment count.
      - Status (`AppUi::StatusLabel`).
      - Priority (`opt`, `AppUi::PriorityIcon`, icon only, tooltip with the word).
      - Type (`opt`).
      - Assignee (`opt`, [User chip](../../components/avatar-and-user-chip.md) → `AppUi::UserChip @linked`).
      - Milestone (`opt`).
      - Due (`end`, sortable; the issue's end date, no wrap).
      - Row actions: a `…` [Dropdown](../../components/dropdown.md) ("Issue actions").
   5. **Footer.** `AppUi::Pager` again (bottom position).
3. **Issue quick view** (overlay). [Issue quick view](../../components/issue-quick-view.md) →
   `Issue::QuickView`. Specified below in "Quick view"; the board and gantt use the same component.

### Quick view
The same panel opens from the issue list, the [task board](task-board.md) and the [gantt](gantt.md). The
behaviour shared by all three (saving, live updates, states, edge cases) is in the
[issue quick view pattern](../../patterns/issue-quick-view.md); this section adds the details of the panel itself.

- **Placement.** At ≥861px it floats over the right side of the page, 440px wide, from under the header to the
  bottom of the viewport, with a left border and a shadow. Nothing under it moves. **Pin** docks it: the page's main
  column gets a 440px right margin and the shadow goes. Layer: `--z-drawer`.
- **Header** (one row, wraps if needed): the issue key (`aprom-4712` style, project code + number), the type label,
  then on the right: Previous issue (↑), Next issue (↓), Pin beside the page (pressed state shows it is pinned; hidden
  at ≤860px), Open full issue (link to `app.project.issue.page`), Close (Esc). Previous is disabled on the first issue
  and Next on the last; the order is `@order` (row order here, lane order on the board, row order on the gantt).
- **Body** (scrolls on its own, 16px padding, 16px gaps):
  1. Subject as [Inline editable](../../components/inline-editable.md) (`AppUi::InlineEditable`), 18px/650.
  2. A summary row: status label, priority icon with its word, "Due <end date>".
  3. The field list (label column 96px, value column fills): Status, Assignee (clearable), Priority, Milestone
     (each a borderless [Select](../../components/select-and-relate-fields.md) → `FormFields::FieldRelate` that shows
     its border on hover), Start and End (native date fields, [Date](../../components/date-checkbox-switch-upload-search.md)
     → `FormFields::FieldDate`), Estimate ([Masked input](../../components/masked-input.md) →
     `FormFields::FieldText @mask`, pattern `00h 00m`).
  4. **Links** section: one row per link: relation word (Blocks, Blocked by, Relates to …; 76px column), then
     "#N subject" as a link button that moves the quick view to that issue, an optional red **Conflict** pill
     (tooltip "Starts before its blocker ends") and the other issue's status label. If any link is in conflict, a
     warning [Callout](../../components/callout-and-alert.md) under the rows names both issues and the dates, and says
     "Move one of them, or remove the link." No links: "No links. Link an issue" (the link opens
     `Issue::LinkIssueModal`).
  5. **Description**: the first three lines (clamped, wraps anywhere), with a "Show more" button in the section
     heading that expands it in place.
  6. **Latest comments**: the latest three ([Comment](../../components/comment.md) → `ConversationUi::CommentItem`,
     without actions), "All N" in the heading links to the full issue's conversation, and a one-line reply field
     with the viewer's avatar ("Reply… Ctrl+Enter sends").
- **Footer**: "Changes save as you make them" and an Open full issue button.
- Type and parent are not editable here: they are edited on the full issue page only.

## Data
- **List.** As today: `store.query('issue', { query, rels, sort, order, page })` from the route, with
  `query = ((<user query>) AND (Issue.projectId : <id>))` and the belongsTo rels only (`ownedBy, assignedTo,
  issuemilestone, project, createdBy, modifiedBy, reportedBy, issuetype, issuestatus, parentissue`). `sort`, `order`,
  `page` and `query` stay query params with `refreshModel`. Tags for the page's rows: one request, as today
  (`visibleTags`). The comment count needs a count field, not the `comments` hasMany (see New).
- **Saved views.** The project's `savedsearch` records (`relatedTo: 'issue'`), as `EzSearch` loads them today. Tab
  counts come from the list's `meta` for the active tab; other tabs' counts need a count query per tab (see New).
- **Quick view.** Loads the issue by number with belongsTo rels only. Comments: their own query, latest 3,
  `store.query('comment', { query: '(Comment.relatedId : <conversationRoomId>)', sort: 'Comment.dateCreated', order:
  'DESC', limit: 3 })`. Links: `services/issue-relations.js`. Estimate: the issue's estimate time logs (`timelog`
  records), queried with their own limit, never through `rels`.
- **Live updates.** Today the list registers no Hermes intents. The quick view registers the same intents as the
  issue page (`issue.status.changed`, `issue.assignee.changed`) through `hermes.register(owner, projectId, …)` while
  it is open, and disposes them on close.

## Interactions
- **Open the quick view:** click the subject. Ctrl/Cmd-click opens `app.project.issue.page` instead. The open row
  gets the accent-soft background and stays highlighted; if the panel would cover it, the row scrolls into view.
- **Quick view keyboard:** Esc closes and returns focus to the row's subject; ↑/↓ move to the previous/next issue in
  row order (when focus is not in a text field).
- **URL:** the open issue is kept as `?issue=<number>` (`UrlState`), so Back closes it and a refresh reopens it. Each
  open pushes a history entry; previous/next replace it.
- **Edit in the quick view:** every field saves on change (`@onFieldChange`), then shows a
  [Toast](../../components/toast.md) with Undo. The subject saves on Enter or blur. A reply sends on Ctrl/Cmd+Enter.
- **Sort:** Subject and Due headers toggle asc/desc (`sort`, `order` query params).
- **Group:** "Group: Status" picks the group key; groups collapse from their header.
- **Bulk:** Select shows checkboxes and the selection bar. Move (status), Assign, Milestone open the bulk
  [Modal](../../components/modal.md) with one field each; Delete opens a
  [Confirm dialog](../../components/confirm-dialog.md) naming the count. The selection survives paging.
- **Row `…` menu:** Delete (ACL `issue.delete`, confirm dialog), plus Open conversation / Start conversation (see
  Change from today).
- **Tag chip:** filters the list by that tag, as today (`filterByTag`).
- **Export:** opens today's export modal (relationship picker, `FormFields::FieldRelateMulti @renderInPlace`).
- **Save view** modal (`AppUi::Modal @size="sm"`): Name (required [Text field](../../components/text-field.md)),
  "Share with the project" ([Checkbox](../../components/date-checkbox-switch-upload-search.md), maps to
  `savedsearch.public`), an info callout "Saves the current filters, grouping and columns." Confirm: Save view.

## States
- **Loaded:** as above.
- **Loading:** `AppUi::Skeleton::ListView` (the route's `index-loading.hbs`) on first load; on paging or a new query
  the table shows skeleton rows (`@isLoading`) and keeps its height.
- **Empty (filters match nothing):** [Empty state](../../components/empty-error-and-loading.md) "No matching issues /
  No issues match these filters." with Clear filters and New issue.
- **Empty (project has no issues):** same component, message "No issues yet", action New issue.
- **Error:** error state "Couldn't load the issues" with Try again (re-runs the query).
- **Quick view loading:** a detail skeleton plus a three-row form skeleton inside the panel.
- **Quick view error:** error state "Couldn't load this issue" with Try again.
- **Quick view deleted:** empty state "Issue deleted", "This issue was deleted by <name> <time> ago. Its links and
  comments are gone too.", with Close.
- **Quick view read-only** (no `issue.update`): an info callout "You can view this issue but not edit it. Your role
  (<role>) is read-only in <project>."; fields and dates disabled, the subject is plain text, no reply field.
- **Quick view changed elsewhere:** see Edge cases.

## Phone and tablet
- **≤860px:** the table keeps its columns that fit; the quick view does not float. A tap on a subject shows a
  **peek bar** at the bottom (8px from each side): status label, "#N subject" on one line with "…", assignee avatar,
  an up chevron. Tapping the bar opens the **full sheet** (`height: min(100%, 844px)`, grab handle on top, the same
  header/body/footer). Pin is hidden.
- **≤600px:** the table becomes cards (`opt` columns hidden): number, subject (wraps), tags and comment count, then
  status label and due date on one row; checkbox on the left, `…` on the right. Group headers stay. Export is in the ⋮ menu
  next to New issue (one action, same dialog). With a selection, the bar shows count, one **Change ▾** menu
  (Move, Priority, Milestone), an icon-only Delete and clear on one row. The list toolbar shows icon-only Select, Group and Columns buttons, and the pager on
  its own row. Tabs scroll sideways. Taps are 44px.

## Edge cases
- **Long subject:** wraps anywhere in the Subject cell and in the quick view; never widens the table.
- **Many tags:** the second line shows as many tags as fit, then a "+N" tag with the rest in its title, as today
  (`hiddenTags`).
- **Long milestone name:** wraps inside its column.
- **Very large counts** (128,410 issues): numbers use thousands separators; the pager shows "1–25 of 128,410".
- **No assignee / no due date:** the cell shows "—"; it is never empty.
- **Quick view changed by someone else** (Hermes event for the open issue): untouched fields update quietly. If the
  user is editing that field, it is not overwritten: an info [Banner](../../components/banner.md) at the top of the
  panel says "<name> changed the status to <value> while you were editing." with Keep mine and Reload.
- **Open issue no longer in the list** (filtered out after an edit): the panel stays open; previous/next use the
  order the list had when it opened.
- **Permissions:** Delete hidden without `issue.delete`; bulk Move/Assign/Milestone hidden without `issue.update`;
  New issue hidden without `issue.create`.

## Change from today
Built in aprom-5151:
- The side panel (`Issue::IssueDetails` in a `col-md-4` with a collapse divider) is now the floating `Issue::QuickView`;
  the list no longer shrinks when an issue opens, and the list-collapse divider is gone. The open issue is kept in the
  URL as `?issue=<number>` (`UrlState`), so Back closes it and a refresh reopens it. Ctrl/Cmd-click on a subject opens
  the issue page.
- The hand-built `<table>` is `AppUi::DataTable` (flat; no grouping yet). The "Overview" column split into Subject
  (number, subject button, tags), Status and Priority (icon with the word as tooltip).
- Top and bottom `.list-controls` are `AppUi::ListToolbar` + `AppUi::Pager`; Export moved to `AppUi::PageHead` next to
  New issue. Select all and the selection bar come from the shared `Selection` (kept across pages).
- Mass update (status, priority, milestone in one modal) is now per-field bulk actions Move, Priority and Milestone,
  one field per modal, plus Delete with a confirm dialog naming the count.
- Page size stays 20.
- Kept gaps: the Start date column (`lo`), the Priority bulk action, the per-row Open / Start thread item in the row
  `…` menu, the priority tooltip.
- Not built (own issues, see New): saved views as tabs and the Save view modal, group by status, the Columns picker,
  bulk Assign, editable Estimate, comment counts. The saved-search picker and Save search dialog of `EzSearch` stay.

## New (needs its own issue)
- Saved searches shown as view tabs with counts, and the Save view modal with "Share with the project": not in the
  app today (saved searches exist only in the `EzSearch` picker). Per-tab counts need a count query or a Gaia count
  endpoint.
- Group by status and the Columns picker: not in the app today.
- Bulk Assign: not in the app today (mass update has no assignee).
- `Issue::QuickView` itself, replacing `Issue::IssueDetails @quickView` here, with `?issue=` in the URL (the list
  keeps the selection in controller state today; board and gantt already use `?issue`).
- Editable Estimate in the quick view: estimates are `timelog` records today, edited on the issue page only; saving
  one value from the quick view needs a defined rule (replace the user's estimate or add one).
- Comment count per row without loading the `comments` hasMany: needs a count field from Gaia.
