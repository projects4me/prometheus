# List toolbar and pager

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Lists · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle

Search and actions above a list; the selection count and bulk actions replace them when rows are selected.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::ListToolbar` | `app/components/app-ui/list-toolbar.hbs` ✓ | [`public/ui-docs/list-toolbar.md`](../../../public/ui-docs/list-toolbar.md) |
| `AppUi::Pager` | `app/components/app-ui/pager.hbs` ✓ | [`public/ui-docs/pager.md`](../../../public/ui-docs/pager.md) |

![List toolbar and pager](img/list-toolbar-and-pager.png)

The image shows, top to bottom: Idle; Rows selected.

## Options

| Option | Values | Default |
|---|---|---|
| `@position` | top \| bottom | `top` |
| `@selection / @rows / @onSelectionChange` | — | — |
| `Pager @offset @limit @count @total @hasMore @disabled` | numbers | — |

## Blocks

<:search> <:actions> <:bulkActions> <:pager>

## States

Each has a picture on the card: First page, Unknown total, Last page, Disabled.

## When it goes wrong

| Case | Rule |
|---|---|
| Narrow (under 600px) | The header holds only the search. One list row follows: select-all, the actions, a spacer, the pager (44px controls, one line). Selecting rows swaps that row for the selection bar. The bottom toolbar and wide mode are unchanged. |
