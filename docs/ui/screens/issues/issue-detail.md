# Issue detail

> **Phase 4 spec, in force.** Canvas artboard `IssueDetail`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.issue.page` (`/app/project/:shortcode/issue/:issue_number`), from `app/router.js` |
| Today | `app/templates/app/project/issue/page.hbs`, which renders `Issue::IssueDetails` (`app/components/issue/issue-details.hbs`) with `Issue::LinkedIssues`, `Issue::IssueTags`, `Issue::AssigneeSelect`, `Issue::BlockedByLabel`, `Issue::FilePreview`, `ConversationUi::CommentItem`/`CommentComposer`, `AppUi::Timeline`, `IntervalSelector`; route `app/routes/app/project/issue/page.js` |
| Page pattern | detail |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/issue-detail-desktop.png) | ![Phone](img/issue-detail-phone.png) |

Tablet: ![Tablet](img/issue-detail-tablet.png)

## Purpose
Read one issue in full and work on it: change its status, discuss it, link it, log time, attach files.

## Regions
1. **Issue head** (no box, above the columns):
   1. Meta row: issue key (`aprom-4712`), type label, the status as a ghost [Button](../../components/button.md) with
      a caret ("Change status", a [Dropdown](../../components/dropdown.md) listing the project's other statuses as
      `AppUi::StatusLabel`), the priority (`AppUi::PriorityIcon` with its word), and a red "Blocked by #N" pill when
      the issue has an open blocker (today's `Issue::BlockedByLabel`).
   2. Subject as `h1` (24px/650), wraps anywhere.
   3. Action row: Edit (links to `app.project.issue.edit`), Watch (toggle), Log time, Link (small buttons); on the
      right, icon buttons Copy link and Delete issue.
2. **Main column** (left, about two thirds):
   1. **Description** [Box](../../components/box.md) (`primary`): the description in the read-only
      [Rich text editor](../../components/rich-text-editor.md) (`AppUi::Editor @readonly`); an Edit description tool
      in the header.
   2. **Linked issues** box (`info`, count in the header, `+` tool = Link issue): rows grouped by relation (Blocked
      by, Blocks, Relates to, Splits into, Split from, Parent of, Child of, as `services/issue-relations.js` returns
      them). Each row: number, subject (link to the issue), status label, assignee avatar, Unlink (×).
   3. **Discussion** box with [Tabs](../../components/tabs-and-breadcrumb.md) Conversation (count) and Activity
      (count):
      - Conversation: [Comment](../../components/comment.md) items (`ConversationUi::CommentItem`: avatar, name,
        Agent tag for agents, relative time, "edited", `…` actions), then the composer: avatar + `AppUi::Editor`
        ("Write a comment… @ to mention, # to link an issue"), "Ctrl+Enter to send" and a primary Comment button.
      - Activity: [Timeline](../../components/key-value-list-timeline-accordion-milestone.md) (`AppUi::Timeline`)
        grouped by date.
3. **Side column** (right, about one third):
   1. **Details** box (`primary`): key–value list (`.kv`): Priority, Type, Milestone, Duration ("24 Nov – 2 Dec ·
      6 days"), Parent (link), Tags ([Tag](../../components/status-tags-labels-and-priority.md) chips + a
      [Dotted add button](../../components/dotted-add-button.md) "Edit tags").
   2. **People** box (`warning`): Assigned to, Owned by, Reported by, Modified by as
      [User chips](../../components/avatar-and-user-chip.md) (`AppUi::UserChip @linked`); Watchers as an avatar stack
      (+N) and a dotted add button "Add watchers".
   3. **Time** box (`danger`): three figures Estimated, Spent, Left; Tabs Time logs / Estimates with a `+` (Log time)
      tool. Each time log row: avatar, duration in bold, description, date, `…` (edit, delete).
   4. **Files** box (`info`, count): each file has an
      [Attachment icon](../../components/status-tags-labels-and-priority.md), its name as a link button (opens the
      preview), size and uploader, and Download. Below: the drop zone
      ([Upload](../../components/date-checkbox-switch-upload-search.md) → `FormFields::FieldUpload`, "Drag files here
      or select a file · Up to 20 MB each").
   5. **Automation runs** box (`default`, count): the issue's workflow runs; see
      [Automation runs and the running tag](#automation-runs-and-the-running-tag).

## Data
- **Issue.** `store.query('issue', { query: '((Issue.projectId : X) AND (Issue.issueNumber : N))', rels, limit: 1 })`
  with belongsTo rels only: `parentissue, assignedTo, ownedBy, modifiedBy, reportedBy, issuetype, conversationroom,
  issuemilestone`. Project statuses and types as today (`project` with `issuestatuses,issuetypes`).
- **Children, each with its own query and limit** (today they all come through `rels` with `limit: -1`; that is the
  pattern to remove):
  - comments: `store.query('comment', { query: '(Comment.relatedId : <conversationRoomId>)', sort:
    'Comment.dateCreated', order: 'DESC', limit: 20 })`, "Show earlier comments" pages further;
  - activities: their own query, newest first, paged;
  - time logs and estimates: `store.query('timelog', …)` per context (spent / estimate), limit 20, "load more";
  - files: `store.query('upload', …)`, limit 20;
  - watchers: `store.query('issuewatcher', …)`;
  - links: `services/issue-relations.js` (`load`).
  - The Conversation, Activity and Files counts come from each query's `meta` total.
- **Live updates.** As today: `hermes.register(this, projectId, { 'issue.status.changed', 'issue.assignee.changed', … })`
  in `controllers/app/project/issue/page.js`, applied only to the open issue (`isOpenIssueEvent`), disposed on exit.

## Interactions
- **Status:** pick from the caret menu; saves at once; toast with Undo.
- **Edit:** goes to [Edit issue](issue-edit.md).
- **Watch:** toggles watching. For core members it is disabled, as today, and Add watchers is offered instead.
- **Log time:** opens the **Log time** modal (`AppUi::Modal @size="sm"`): Time spent (required,
  [Masked input](../../components/masked-input.md), info "Use h and m, e.g. 2h 15m"), Date
  (`FormFields::FieldDate`), What did you work on? ([Text area](../../components/text-area.md)). Confirm: Log time.
  The `+` on the Estimates tab opens the same modal titled for an estimate.
- **Link / `+` on Linked issues:** opens today's `Issue::LinkIssueModal` (canvas: "Link issues to #N": relation
  picker, search by number or subject, results with checkboxes, confirm "Link N issue(s)"). Unlink (×) removes the
  link after a toast with Undo.
- **Copy link:** copies the issue URL; toast "Link copied".
- **Delete issue:** [Confirm dialog](../../components/confirm-dialog.md) "Delete issue #N?", "Its comments, time logs
  and files are deleted too. Linked issues lose the link.", confirm "Delete issue". After delete: toast and back to
  the issue list.
- **Edit description:** turns the description into the editable `AppUi::Editor` in place with Save/Cancel.
- **Edit tags:** opens the tags modal: multi-select with chips, existing tags with their issue counts, and
  "Add “<text>”" when nothing matches ([Tags editor](../../components/tags-editor.md) → `Tags::EditModal`).
- **Add watchers:** modal (`sm`) with `FormFields::FieldRelateMulti @relateType="relate-user"` for people and agents.
- **File:** clicking the name opens the preview in a [Large modal](../../components/large-modal-and-bottom-sheet.md)
  (`AppUi::Modal @size="lg"`; Download, Close, left button Delete). Download from the row icon.
- **Comment:** Ctrl/Cmd+Enter or Comment sends; `@` mentions members, `#` links issues.
- **Tabs:** Conversation/Activity and Time logs/Estimates switch in place; the active tab is not in the URL. Today's
  `s_id` scroll-and-highlight (open a comment, estimate or time log from a notification) still scrolls to the item
  and selects the right tab.

## States
- **Loaded:** as above.
- **Loading:** `AppUi::Skeleton::IssueDetail` (route `page-loading.hbs`); each box that loads its own children shows
  its own skeleton rows at final height.
- **Empty pieces:** no links: "Not linked to anything yet." + Link issue; no comments: "No comments yet. Start the
  conversation."; no time logs: "No time logged."; no files: only the drop zone. Each uses
  [Empty state](../../components/empty-error-and-loading.md) `small`.
- **Error:** issue failed: page error state with Try again. A child query failed: that box alone shows "Couldn't
  load <the comments>" with Try again; the rest of the page works.
- **Not found / deleted:** "This issue doesn't exist or was deleted." with a link back to the issue list.
- **Read-only** (no `issue.update`): Edit, status caret, Edit description, Edit tags and Unlink are hidden; comments
  follow their own ACL.

## Phone and tablet
- **≤860px:** one column. The order is: issue head, Description, Linked issues, Discussion, then Details, People,
  Time, Files, Automation runs (side boxes move below).
- **≤600px, full page only** (not the quick view): the two columns dissolve and the boxes follow this order:
  Description, Details, People, Linked issues, Time, Files, Automation runs, Discussion (CSS `order`; the markup and so the keyboard
  and screen-reader order stay as on desktop).
- **≤600px:** the meta row wraps (the Blocked pill drops to its own line); the action row keeps Edit, Watch, Log
  time, Link and moves Copy link and Delete to the next line on the right. Linked-issue rows wrap the subject next to
  the number. The Time figures stack. Taps are 44px; the composer's Comment button stays under the editor.

## Edge cases
- **Long subject:** wraps in the head; in linked-issue rows and the breadcrumb it wraps (rows) or cuts off with "…"
  and a tooltip (breadcrumb).
- **Long URL or word in the description or a comment:** wraps anywhere; never widens the column.
- **Very many comments or links** (1,204 comments, 412 links): only the first page loads; the count shows the total;
  "Show more" loads the next page.
- **Very large time totals:** numbers wrap within their figure (`overflow-wrap: anywhere`), use separators.
- **Long file names:** wrap anywhere inside the row.
- **No assignee / owner:** the chip shows "Unassigned" / "—".
- **Changed by someone else** while open: Hermes updates status and assignee in place; a field being edited is not
  overwritten.

## Automation runs and the running tag
Canvas doc *Workflow canvas, runs and observability views* §3 (saving never waits for workflows, PP-003) and §5 (runs
per record). The run page and run status badge are in [Workflow run](../ws/workflow-run.md) and the editor spec's
[run status table](../ws/workflow.md#run-detail).

### Automation runs box (aprom-5873)
- Side column, after Files. Box `default`, title "Automation runs", the total count in the header.
- Rows, newest first: the run status badge (`AppUi::Tag`), the workflow name (wraps anywhere), Started (relative,
  exact time in the tooltip) and Duration ("Running for 2m" while active) muted on the second line. The status badge
  links to the run page (`app.workflow.run`); one tab stop per row.
- Data: `store.query('workflowrun', { query: '((Workflowrun.entityType : Issue) AND (Workflowrun.entityId : <issue
  id>))', sort: 'Workflowrun.startedAt', order: 'DESC', limit: 5 })`, then the workflows of those rows in one
  `anyOf('Workflow', 'id', ids)` query. **Show more** loads the next 5. Its own query, never `rels` on the issue.
- Visibility: today's run ACL. The box is hidden when the ACL service doesn't grant reading workflow runs; a run
  Gaia doesn't return isn't shown (Gaia decides).
- Live: on `workflow.run.finished` for this issue (aprom-5706's handler) reload the first page; on Hermes reconnect,
  too.
- States: loading, three skeleton rows; empty, `AppUi::EmptyState` small "No automation has run on this issue.";
  error, "Couldn't load the runs" with Try again, the rest of the page works.
- 1440px: in the side column. ≤860px (820px): after Files, as the side boxes move below. ≤600px (390px): after Files
  in the CSS order; rows wrap, 44px tap on the badge.

### Automation running tag (aprom-5877)
- While runs the issue triggered are active (`queued`, `running`, `waiting`, `compensating`): an `AppUi::Tag`
  `@variant="primary"` with a small spinner icon, "Automation running", at the end of the issue head's meta row
  (after the Blocked pill). One run: it links to that run's page. Several: "2 automations running", linking to the
  Automation runs box (scrolls to it).
- It appears later than the page: it takes no reserved space in the meta row, and its appearing must not move the
  subject or the action rows (the meta row keeps its height: the tag is no taller than the status button). It goes
  when the last active run finishes.
- Data: on page load and on Hermes reconnect, `store.query('workflowrun', { query: '((Workflowrun.entityType :
  Issue) AND (Workflowrun.entityId : <id>) AND (Workflowrun.status CONTAINS queued,running,waiting,compensating))',
  limit: 10 })`. `workflow.run.started` for this issue adds the run; `workflow.run.finished` removes it and re-reads
  the issue when the event says the run changed it (canvas doc §3). Needs Gaia agaia-5866 and Hermes ah-5867.
- Same visibility as the box. Not shown in the quick view.
- ≤600px (390px): the tag wraps with the meta row like the Blocked pill, on its own line when it doesn't fit.

## Change from today
- The single record box with the subject in its header becomes a page head (meta row, `h1`, action row) plus boxes.
- Toolbar icon buttons (edit pencil, watcher eye, add watcher) become labelled buttons Edit, Watch, Log time, Link.
- The assignee block at the top of the record box and the Members box merge into the People box.
- "Estimates" box and the time log list merge into one Time box with tabs and totals.
- Activities move from their own box into a tab beside Conversation.
- Files move from an attachments grid to a list with a drop zone; delete moves into the preview modal.
- **Gap:** inline assignee change on this page (`Issue::AssigneeSelect`) is not shown in the People box. Keep the
  Assigned to chip as a picker.
- **Gap:** edit and delete per estimate (today's pencil/trash on each estimate) must stay in the row `…` menu on the
  Estimates tab.
- **Gap:** files show no image thumbnails on the canvas; keep `fileThumbnail` as the icon when present.

## Built in aprom-5154
Built on `AppUi::PageHead`, `AppUi::Box`, `AppUi::Tabs`, the key-value list, `AppUi::UserChip`, `AppUi::DottedAddButton` and `AppUi::EmptyState`; the two-column grid is `.issue-detail__layout`, one column from 860px down and in the quick view. Still to build, each its own issue: Link button in the action row (Link issue is the `+` tool of the Linked issues box), count on Linked issues, Copy link, Delete issue, in-place description edit, Estimated/Spent/Left totals, masked time input, per-box child queries and "load more", the Add watchers stack, and moving file delete into the preview modal (it stays a row icon).

## New (needs its own issue)
- Automation runs box: aprom-5873. Automation running tag: aprom-5877 (with agaia-5866, ah-5867). A non-blocking
  notice when a run that touched the issue fails (canvas doc §3): no issue yet.
- Delete issue and Copy link on the detail page: not in the app today (delete is only in the list's row menu).
- Inline edit of the description from the Description box: not in the app today (description is edited on the edit
  page).
- Estimated / Spent / Left totals at the top of the Time box: not in the app today.
- Masked "1h 30m" time input replacing `IntervalSelector` (days/hours/minutes): the pattern mask is new (see
  [form states](issue-form-states.md)).
- Paging comments, activities, time logs and files with their own queries instead of `rels`: route change, no Gaia
  contract change.
