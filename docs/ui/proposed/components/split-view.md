# Split view

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** New component · **Phase 4 change:** New component

Side-by-side panes (list and detail, page tree and editor, chat and plan) where people decide which pane gets the space. Side panes collapse to a strip, resize by dragging, and any pane can take the full width for a while.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::SplitView` | **new** | — |

> Not in the app today. Width, collapsed and expanded state are remembered per user and per page in the browser first; syncing them to the user's account later is a Gaia contract change with its own issue.

![Split view](img/split-view.png)

The image shows, top to bottom: Live: collapse with ‹, expand with ⤢, restore with Restore (or Esc); Dragging a divider (the width shows while you drag); Side pane collapsed to a strip; Main pane expanded.

## Options

| Option | Values | Default |
|---|---|---|
| `panes` **NEW** | list of panes, left to right; one is the main pane | — |
| `pane @key / @label / @icon / @count` **NEW** | the strip shows icon, label and count | — |
| `pane @width / @minWidth / @maxWidth` **NEW** | px; side panes only | `300 / 220 / 480` |
| `pane @collapsible / @expandable` **NEW** | boolean | `true` |
| `@presets` **NEW** | named layouts, e.g. Discuss / Review plan | — |
| `@storageKey` **NEW** | remembers widths, collapsed panes and preset per user, per page | `route name` |
| `@onLayoutChange` **NEW** | action(layout) | — |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## Blocks

<:pane> per pane, <:tools> in each pane header

## When it goes wrong

| Case | Rule |
|---|---|
| Narrow window (861–1180px) | The main pane never drops below 480px: dragging stops there, and the widest side pane collapses first if the window shrinks. |
| Phone (860px and below) | Phones keep their own pattern (back button, tabs or a drawer). |

## Rules

- Collapse is the basic move; dragging is for fine-tuning. Every pane can always be brought back from its strip.
- The divider is a real control: arrows resize by 16px, Home/End go to the min/max width, Enter collapses, double-click resets.
- Expanding a pane is temporary: Restore or Esc brings back the layout as it was.
- Nothing changes the layout on its own. A new plan suggests Review plan; it never switches for you (principle 1).
- The layout is remembered per user and per page in the browser first. Syncing it to the account is a Gaia contract change, done later.
