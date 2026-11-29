# Split view

> **Proposed (Phase 4), not yet in force.** Component: [Split view](../components/split-view.md) (`AppUi::SplitView`, **new**).

Screens with several side-by-side panes where the user's focus moves between them over time: on Ideas the chat
matters first and the plan later; on Docs the page tree, the editor and the comments compete for width. The split
view gives the user control of the space.

| Docs | Ideas |
|---|---|
| ![Docs](../screens/collab/img/docs-desktop.png) | ![Ideas](../screens/collab/img/ideas-desktop.png) |

## Used by

| Screen | Panes (left to right) | Presets |
|---|---|---|
| [Docs](../screens/collab/docs.md) | Page tree · document (main) · comments | — |
| [Threads](../screens/collab/threads.md) | Thread list · thread (main) · details | — |
| [Ideas](../screens/collab/ideas.md) | Chat · plan (main) | **Discuss** (chat wide) / **Review plan** (plan wide) |
| [Roles](../screens/admin/roles.md) | Role list · role (main) | — |

## Mechanisms

1. **Collapse** (every side pane). The collapse button in the pane header shrinks it to a 44px strip with its icon,
   vertical label and a count badge (for example unread comments). Clicking the strip restores it.
2. **Resize** (desktop). A handle sits between panes: drag to resize within the pane's min/max; double-click resets
   the default width; the width shows while dragging. Keyboard: focus the handle (`role="separator"`), arrows
   resize 16px, Home/End go to min/max, Enter collapses.
3. **Expand** (any pane). The expand button gives that pane the whole split view; the others collapse to strips.
   **Restore** (or Esc) returns to the previous layout.
4. **Presets** only where the work has clear phases (Ideas). A segmented control switches between named layouts;
   the screen may suggest one ("Plan v3 is ready · Review plan").

## Rules

- Widths, collapsed panes and the expanded pane are remembered **per user, per page** in the browser. Syncing them
  to the user's account is a later Gaia contract change with its own issue.
- The main pane never collapses; it has a minimum width (default 360px). If the window gets too narrow for the
  open side panes at their minimums, the rightmost side pane collapses first.
- At ≤1180px side panes cap at 300px. At ≤860px there is no split view: the panes stack and the screen shows one at
  a time with a back button (list → detail), or as a sequence of sections (Docs: tree as a drawer, comments below).
- Each pane has its own vertical scroll; the split view itself never scrolls (principle 9).
- Collapse and expand are instant (no width animation) when `prefers-reduced-motion` is set.

## Options (summary)

`SplitView`: `@panes` (blocks), `@flush` (no outer border), `@storageKey` (per page). `SplitView` pane:
`@key`, `@label`, `@icon`, `@count`, `@side` (false for the main pane), `@width` / `@minWidth` / `@maxWidth`,
`@expandable`, `@collapsible`, `@hideOnPhone`, `@edge` (left/right), blocks `<:tools>` and `<:body>`. Full table on
the [component page](../components/split-view.md).
