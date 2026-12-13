# Split view

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** New component · **Phase 4 change:** New component

Side-by-side panes (list and detail, page tree and editor, chat and plan) where people decide which pane gets the space. Side panes collapse to a strip, resize by dragging, and any pane can take the full width for a while.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::SplitView`, `AppUi::SplitView::Pane` | `app/components/app-ui/split-view.js`, `split-view/pane.js`; rules in `app/utils/split-view-layout.js` | [`public/ui-docs/app-ui-split-view.md`](../../../public/ui-docs/app-ui-split-view.md) |

> Built in aprom-5149 (Component Library: Navigation → SplitView). `@presets` is not built yet: it comes with the Ideas screen. Width, collapsed and expanded state are remembered per user and per page in the browser first; syncing them to the user's account later is a Gaia contract change with its own issue.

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

Options marked **NEW** were added by this component's Phase 4 issue (aprom-5149), except `@presets`. The component also takes `@flush`, `@phonePane`, `@onPhoneBack` and `@onPhoneShow`, and each pane `@side`, `@hideOnPhone`, `@edge` and `@headless` (see the [pattern](../patterns/split-view.md) and the ui-docs page).

## Blocks

`split.pane` per pane (yielded), with `<:tools>` in the pane header and `<:body>` for its content

## When it goes wrong

| Case | Rule |
|---|---|
| Narrow window (861–1180px) | The main pane never drops below 480px: dragging stops there, and the widest side pane collapses first if the window shrinks. |
| Phone (860px and below) | Phones keep their own pattern (back button, tabs or a drawer). A side pane's collapse button shows the main pane, the opposite of the back button, and is never saved to the layout; it is hidden when there is no main pane. Pages that drive `@phonePane` from the route pass `@onPhoneShow(key)` to set it. |
| Phone, panes that are routes | When the detail is a child route (Threads, Ideas), the page passes `@phonePane` from the route (the list on the index route, the detail pane on the others) and `@onPhoneBack`, which goes to the index route with the list's query params. `phoneChoice` is never reset by a route change, so leaving it to the component keeps the old pane after a row opens. The index route must not redirect at 860px and below (`viewport.isTablet`), or back lands on the detail again. |

## Rules

- Collapse is the basic move; dragging is for fine-tuning. Every pane can always be brought back from its strip.
- The divider is a visible band with a grip (⋮), like the Gantt's grid divider; it turns brand-coloured on hover, focus and while dragging. It is also a real control: arrows resize by 16px, Home/End go to the min/max width, Enter collapses, double-click resets.
- Expanding a pane is temporary: Restore or Esc brings back the layout as it was.
- Nothing changes the layout on its own. A new plan suggests Review plan; it never switches for you (principle 1).
- A pane is `@headless` (no header, so no title, tools, expand or collapse of its own) only when its layout already has a head that names it: a split view nested in an outer pane, like the Docs paper pane under the doc pane's head. Phones still show its header when it has a back button, so pane switching keeps working.
- The layout is remembered per user and per page in the browser first. Syncing it to the account is a Gaia contract change, done later.
