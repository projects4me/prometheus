# Issue quick view

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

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

## Built (aprom-5150)

`Issue::QuickView` is in `app/components/issue/quick-view.{hbs,js}`; the gantt uses it and
`AppUi::GanttChart::IssueDetailsPanel` (with its side-column/bottom-sheet switch and divider) is deleted. Data
loading is `utils/issue/quick-view-data.js`, the field rules (what each field writes, undo snapshots, link
conflicts) `utils/issue/quick-view-fields.js`, and posting a reply `utils/issue/issue-comment-writer.js` (shared
with `Issue::IssueDetails`). Library entry: `/app/developer/components/issue-quick-view`; ui-docs:
`public/ui-docs/issue-quick-view.md`.

| Option | As built |
|---|---|
| `@issue` / `@issueId` | The record, or an id it loads with belongsTo rels only; links and the latest 3 comments load with their own queries |
| `@editableFields` | Status, assignee, priority, milestone, start and end save in place. The estimate is shown (`@estimate`, minutes); it is the sum of estimate time logs, each with a description, so it is changed on the full issue page |
| `@order`, `@onNavigate(id)` | ↑ / ↓ and the header arrows; they disable at the ends and when the open issue leaves the order |
| `@pinned`, `@onPinChange` | Without `@pinned` the user's choice is kept in the browser (`issue-quick-view-pinned`) |
| `@onClose` | The caller keeps the open issue in the URL (`?issue=`, the gantt's `UrlState`) |
| `@onFieldChange(field, value)` | Called after a field saved (and after an Undo); the panel saves through the store itself and shows the Undo toast |
| `@members`, `@milestones` | The assignee and milestone options |
| `@readOnly` | Forces the read-only state; otherwise it follows `issue.update` |

Phones and tablets (`viewport.isTablet`, ≤860px) get the peek bar and the full sheet, rendered at the end of the
body so no container clips them. Not built here: the "changed while you were editing" banner (Hermes; untouched
fields already update from the store), the board's and the issue list's adoption (their screen issues).

### Classes

`.issue-quick-view` (`--floating`, `--pinned`, `--sheet`) is the root in the caller's container (which needs
`position: relative`); `.issue-quick-view__surface` (`--floating`, `--pinned`, `--sheet`, `--peek`) holds the
content; parts: `__peek`, `__peek-open`, `__peek-subject`, `__panel`, `__header`, `__key`, `__type`,
`__header-actions`, `__icon-link`, `__body`, `__skeleton`, `__subject-text`, `__summary`, `__fields`, `__field`,
`__label`, `__value`, `__section`, `__section-title`, `__links`, `__link`, `__relation`, `__link-open`,
`__link-subject`, `__more`, `__none`, `__description` (`--clamped`), `__footer`, `__hint`.
