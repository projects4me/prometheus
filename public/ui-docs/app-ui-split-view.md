## Overview

`AppUi::SplitView` lays out side-by-side panes where the user decides which pane gets the space: a list and its detail, a page tree, an editor and its comments. One pane is the main pane; the others are side panes.

- **Collapse**: the ‹ button in a side pane's header shrinks it to a 44px strip with its icon, its label written vertically and its count. Clicking the strip brings it back.
- **Resize**: drag the divider next to a side pane; its width shows while you drag, and double-click resets the default width. The divider is a keyboard control (`role="separator"`): arrows resize by 16px, Home and End go to the minimum and maximum width, Enter collapses the pane.
- **Expand**: the ⤢ button gives a pane the whole split view and shows the others as strips. **Restore** (or Esc) brings back the layout as it was.
- **Narrow windows**: the main pane never gets narrower than its minimum (360px, 480px in windows up to 1180px): dragging stops there, and when the window is too narrow the rightmost side pane collapses for now, without changing the kept layout. Side panes cap at 300px in windows up to 1180px.
- **Phones** (860px and below): one pane shows at a time, the main pane first. Panes after the first have a back button; `showPane(key)` shows another pane (a list shows the detail once an item is chosen). A side pane's collapse button shows the main pane instead (the opposite of back; it isn't saved in the layout, and it is hidden without a main pane).

Widths, collapsed panes and the expanded pane are kept per user and per page in the browser (`@storageKey`, the route name by default). Each pane scrolls on its own; the split view itself never scrolls, so give it a height (the region it fills).

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @storageKey | String | the route name | The key the layout is kept under |
| @flush | Boolean | false | No outer border or rounded corners |
| @phonePane | String | the main pane | The key of the pane phones show. When you pass it, also handle `@onPhoneBack` |

### Pane (`split.pane`)

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @key | String | required | Unique in the split view; the layout is kept by it |
| @label | String | required | The pane's title, already translated; also the strip's label |
| @icon | String | none | An `AppUi::Icon` name for the header and the strip |
| @count | Number | none | A badge in the header and the strip, for example unread comments |
| @side | Boolean | true | `false` for the main pane (exactly one) |
| @width / @minWidth / @maxWidth | Number (px) | 300 / 220 / 480 | Side panes only. On the main pane `@minWidth` is its minimum (360) |
| @collapsible | Boolean | true | Side panes only: the collapse button |
| @expandable | Boolean | true | The expand button |
| @hideOnPhone | Boolean | false | Phones never show this pane |
| @edge | String | from the order | `left` or `right` of the main pane |
| @headless | Boolean | false | No header (title, tools, expand, collapse); the body keeps its own scroll. Only for a pane whose layout already has a head that names it, such as a split view inside an outer pane (the Docs paper pane). Phones still show the header when the pane has a back button |

## Blocks

- default: yields `split` with `pane`, `showPane(key)`, `restore()` and `layout`.
- pane `tools`: buttons in the pane header, before expand and collapse.
- pane `body`: the pane's content; it scrolls on its own.

## Events

| Callback | Payload |
|---|---|
| @onLayoutChange | `{ widths, collapsed, expanded }` after every change the user makes |
| @onPhoneBack | the key of the pane whose back button was pressed |
| @onPhoneShow | the key of the main pane, when a side pane's collapse button is pressed on a phone (without it the component shows the pane itself) |

## Do and Avoid

- Use a split view only where people move between panes over time (Threads, Docs, Ideas, Roles); a page with one list uses the page layout.
- Give every pane a short label and an icon, so its strip still says what it is.
- Never change the layout on the user's behalf; suggest it instead (principle 1).
- Avoid nesting split views, and avoid scrolling the split view itself: put the scrolling content in a pane body.
