## Overview

`Issue::QuickView` opens an issue beside the task board, the gantt or the issue list, so the user can read and change it without leaving the page. The caller decides which issue is open (and keeps it in the URL, `?issue=`); the panel loads the issue's links and latest comments with their own queries.

- **Layout**: over 860px it floats over the right side of the caller's container (440px, `--p4m-shadow-2`), so nothing on the page moves. The pin button docks it as a column and the page reflows; the choice is kept in the browser. Up to 860px it shows a peek bar at the bottom first (status, key, subject, assignee); tapping it opens a full-screen sheet, and × goes back to the bar.
- **Header**: the issue key and type, ↑ / ↓ previous and next, pin, open full issue and close.
- **Fields**: the subject, status, assignee, priority, milestone, start and end are edited in place. Each saves at once through the store; a toast confirms with **Undo**. A failed save puts the value back and shows the error on the field. The estimate is shown; it is changed on the full issue page. Type and parent are edited on the full issue page only.
- **Links**: the first five, then "N more". A "blocks" link whose blocked issue starts before the blocker ends shows a Conflict chip and a callout. Clicking a link opens that issue in the same panel.
- **Description**: three lines, then Show more.
- **Comments**: the latest three, "All N" to the full issue, and a reply box (Ctrl/Cmd+Enter sends).
- **Keyboard**: focus moves into the panel on open and back on close; Esc closes; ↑ / ↓ walk `@order` when focus is not in a field, and stop at the ends.
- **States**: loading (skeleton lines), error with Try again, deleted with Close, read only (an info callout, values only).
- **Surface**: it renders inside [`AppUi::SidePanel`](app-ui-side-panel.md), which owns the layouts, the peek bar, Esc, focus and the pin (kept under `issue-quick-view-pinned`).
- **Container**: the caller's container needs `position: relative` for the floating panel, and to be a flex row for the pinned column.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @issue | Issue | none | The open issue |
| @issueId | String | none | Without @issue: the id it loads (belongsTo rels only) |
| @order | Array | none | Issue ids for previous / next (lane order on the board, row order on the gantt) |
| @editableFields | Array | all seven | Which of status, assignee, priority, milestone, start, end, estimate are editable |
| @pinned | Boolean | the stored choice | Docked as a column instead of floating |
| @members | Array | none | The assignee options (project members, people and agents) |
| @milestones | Array | none | The milestone options |
| @estimate | Number | none | The estimate in minutes |
| @readOnly | Boolean | false | Forces the read-only state; otherwise it follows `issue.update` |

## Events

| Callback | Payload |
|---|---|
| @onClose | none |
| @onNavigate | the id of the issue to open (previous, next or a link) |
| @onFieldChange | field, value; after a field saved or an Undo |
| @onPinChange | pinned |

## Do and Avoid

- Use it for a quick look and quick changes from a board, gantt or list. Ctrl/Cmd-click on the trigger still opens the full issue page.
- Keep the open issue in the URL through `UrlState`, so reload and back keep it.
- Don't load comments or other hasMany relations through `rels` for it; it loads its own.
- Don't open a second overlay beside it; a modal opened from it stacks on top.
