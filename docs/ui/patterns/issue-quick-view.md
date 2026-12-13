# Issue quick view

> **Phase 4 spec, in force.** Component: [Issue quick view](../components/issue-quick-view.md)
> (`Issue::QuickView`, **new**, generalises `AppUi::GanttChart::IssueDetailsPanel`).

Opens an issue beside the task board, the gantt or the issue list, so the user can read and change it without
leaving the page.

| Desktop and tablet | Phone |
|---|---|
| ![Quick view on the gantt](../screens/issues/img/gantt-desktop.png) | ![Board on a phone](../screens/issues/img/task-board-phone.png) |

## Where it opens

| Screen | Trigger | Selection shown as | Previous / next order |
|---|---|---|---|
| [Task board](../screens/issues/task-board.md) | Click a card (its subject is the button) | Accent outline on the card | Lane order, top to bottom, lanes left to right |
| [Gantt](../screens/issues/gantt.md) | Click a row title (left list) or a bar | Row highlighted; that issue's dependency lines emphasised, the rest dimmed | Row order |
| [Issue list](../screens/issues/issue-list.md) | Click the subject | Row highlighted | Current sort and page |

Ctrl/Cmd-click (or middle click) on the same element opens the full issue page instead; it is a real link
underneath, so open-in-new-tab works.

## Layout

The surface below (floating, pinned, peek and sheet, Esc, focus and the remembered pin) is
[`AppUi::SidePanel`](../components/side-panel.md); the quick view draws the content inside it.

- **Desktop and tablet (>860px): floating.** A 440px panel over the right side of the content, starting below the header,
  full height, `--p4m-shadow-2`, at `--p4m-z-dropdown-raised` (above the page's search bars). Nothing on the page
  moves (principle 1).
- **Pinned.** The pin button docks it as a column: the content area gets a 440px right margin and the page reflows.
  The choice is remembered per user in the browser.
- **Phone (≤860px): peek, then sheet.** Selecting shows a peek bar at the bottom (status, number, subject, assignee,
  chevron). Tapping it opens a full-screen sheet with the same content. Back or × returns to the peek bar.

## Content, top to bottom

0. Optional back bar above the header: `@backLabel` and `@onBack` together show a link-style button with a
   chevron-left and the label (wraps); it calls `@onBack`. × and Esc still close the whole panel. Used when the
   calendar day panel opens an issue (screen `cal-day-panel-issue`).
1. Header: issue key and type; ↑ / ↓ previous / next; pin; open full issue; close.
2. Subject, editable in place (`AppUi::InlineEditable`); status, priority and due date as a summary line.
3. Fields, each editable where it sits: **status, assignee, priority, milestone, start, end, estimate** (the
   estimate uses the duration mask). Type and parent are edited on the full issue page only.
4. Links: each linked issue (relation, number, subject, status); clicking one opens it in the same panel. A
   conflict (for example a "blocks" link whose blocked issue starts before the blocker ends) shows a warning chip
   and a callout saying what to change.
5. Description, clamped to three lines with "Show more".
6. Latest comments (two to three) with "All N" to the full issue, and a reply box (Ctrl/Cmd+Enter sends).
7. Footer: "Changes save as you make them" and **Open full issue**.

## Behaviour

- **Saves per field, immediately,** through the store; a toast confirms with **Undo**. A failed save reverts the
  field and shows the error inline on that field.
- **Board:** changing the status moves the card to its new lane; it stays selected. **Gantt:** changing dates moves
  the bar and re-checks conflicts. **List:** the row updates in place.
- **URL:** the open issue is in the query string (`?issue=4752`, through `UrlState`), so reload and back keep it.
- **Keyboard:** Esc closes; ↑ / ↓ move through the order when focus isn't in a field; focus moves into the panel on
  open and back to the card/row/bar on close.
- **One overlay at a time:** opening the quick view closes menus; opening a modal from it (for example a link
  picker) stacks the modal on top, which is the only allowed stacking.
- **Live updates** arrive through Hermes. Untouched fields update quietly. If someone changes a field the user is
  editing, the panel shows a banner, "*Name* changed the status to In Review while you were editing", with **Keep
  mine** and **Reload**; the user's typing is never overwritten.
- The selected card, row or bar scrolls into view if the panel would cover it.

## Data

Load the issue with its belongsTo `rels` only (status, assignee, priority, milestone, type). Load links with their
own query. Load comments separately with their own query, sort and `limit` (latest 3), never through `rels`.
Showing the panel for the next issue cancels the previous issue's pending requests.

## States

| State | Shows |
|---|---|
| Loading | Header plus skeleton lines (`AppUi::Skeleton::*`), same width |
| Error | Error state with **Try again**, inside the panel |
| Deleted | "This issue was deleted by *Name* …" with **Close** |
| Read only | Info callout ("You can view this issue but not edit it. Your role …"); fields shown as values |
| Changed by someone else | The banner above |

## Edge cases

- A long subject wraps (no clamp in the panel). Long link subjects cut off with "…" and a `title`.
- No assignee / no milestone / no dates: the field shows "—" and is still editable.
- Many links: the first five, then "N more" to the full issue.
- The previous/next order changes while open (live update, filter): ↑ / ↓ use the current order; if the open issue
  leaves the order, the arrows disable at the ends rather than jumping.
