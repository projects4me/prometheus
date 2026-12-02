## Overview

`AppUi::Tabs` is a tab row with its panes (`app-ui-tabs` BEM classes, tokens only). The row is a `tablist` with roving focus: Left/Right and Home/End move between tabs and open the one reached. A row wider than its box scrolls sideways inside itself and keeps the active tab in view. A vertical mouse wheel over the row scrolls it sideways while it can still move that way (then the page scrolls again), and a ‹ and › button at the ends, shown while the row overflows (dimmed when there is nothing more that way), scroll it by about a row width. The buttons are hidden at phone width, where touch scrolling applies. It replaces hand-written tab markup. It holds no state: the caller passes the name of the active tab and changes it in `@onChange`. It is used by the Component Library documentation viewer and the role permissions.

The `:tabs` block yields `t.tab` for each header; the `:panes` block yields `t.pane` for each content. Both take `@name`; `t.tab` also takes an optional `@count`, shown as a count label (0 is shown). A pane is rendered only while its name is the active one.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `@active` | string | none | The name of the active tab |
| `...attributes` | HTML attributes | none | Applied to the wrapping `.app-ui-tabs` element; on `t.tab` they go on the link, on `t.pane` on the pane |

## Blocks

| Block | Yields | Meaning |
|---|---|---|
| `:tabs` | `t` with `tab` and `pane` | The headers. Each `t.tab` takes `@name` and yields its label |
| `:tools` | none | Optional. Tools shown on the right of the tab bar |
| `:panes` | `t` with `tab` and `pane` | The contents. Each `t.pane` takes `@name` and yields its content |

## Events

| Callback | Payload |
|---|---|
| `@onChange` | The `name` of the tab that was clicked |

## Do and Avoid

### Do

- Keep the active name in the caller and update it in `@onChange`.
- Give each `t.tab` and its `t.pane` the same `@name`.
- Use `data-test-*` attributes on tabs and panes for tests.

### Avoid

- Do not add `data-toggle="tab"` or Bootstrap tab JavaScript: the component switches panes itself.
- Do not build a second copy of the nav-tabs markup in a page.
