# Issue quick view

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** New component · **Phase 4 change:** New component

Opens an issue beside the task board, gantt or issue list without leaving the page. On desktop and tablet it floats over the right side, so nothing on the page moves; Pin docks it as a column. On phones a tap shows a peek bar, and tapping the bar opens a full sheet.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `Issue::QuickView (generalises GanttChart::IssueDetailsPanel)` | **new** | — |

> Generalises `AppUi::GanttChart::IssueDetailsPanel` (`app/components/app-ui/gantt-chart/issue-details-panel`). Build it as `Issue::QuickView` in `app/components/issue/` and move the gantt onto it, rather than keeping two panels.

![Issue quick view](img/issue-quick-view.png)

The image shows, top to bottom: Open (edit fields in place; previous/next walk the lane or rows); Phone: peek bar first, tap for the full sheet.

## Options

| Option | Values | Default |
|---|---|---|
| `@issue / @issueId` **NEW** | record, or an id it loads (subject, fields, links, latest 3 comments) | — |
| `@editableFields` **NEW** | status, assignee, priority, milestone, start, end, estimate | `all seven` |
| `@order` **NEW** | ids for previous/next (lane order on the board, row order on the gantt) | — |
| `@pinned` **NEW** | docked as a column instead of floating | `false` |
| `@onClose / @onNavigate(id)` **NEW** | actions; the open issue is kept in the URL (?issue=4752) | — |
| `@onFieldChange(field, value)` **NEW** | saves at once, toast with Undo | — |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## States

Each has a picture on the card: Loading, Error, Deleted, Read only.

## When it goes wrong

| Case | Rule |
|---|---|
| Someone else changed it while you were editing | Live updates arrive through Hermes. Untouched fields update quietly; a field you are editing is never overwritten. You choose Keep mine or Reload. |

## Rules

- Click opens the quick view; Ctrl/Cmd-click or Open full issue goes to the issue page. Esc closes; ↑/↓ move to the previous/next issue.
- Board: changing the status moves the card to its new lane and it stays selected. Gantt: the open issue’s dependency chain is highlighted; changing dates moves the bar and flags new conflicts.
- The selected card, row or bar stays highlighted and scrolls into view if the panel would cover it.
- Comments load with their own query and limit (latest 3), never through rels.
- Type and parent are edited on the full issue page only.
