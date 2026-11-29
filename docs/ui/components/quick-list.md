# Quick list

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Lists · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

A narrow list of records in a box, for side lists and list-and-detail screens. Loading, empty and error states built in.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `QuickList` | `app/components/quick-list/index.hbs` ✓ | [`public/ui-docs/quick-list.md`](../../../../public/ui-docs/quick-list.md) |
| `QuickList::Item` | `app/components/quick-list/item.hbs` ✓ | — |

![Quick list](img/quick-list.png)

The image shows, top to bottom: Default with active row; Grouped.

## Options

| Option | Values | Default |
|---|---|---|
| `@title / @items / @total / @hasNext` | — | — |
| `@isLoading / @error / @onRetry` | states | — |
| `@selectable / @onSelect` | checkboxes | `false` |
| `@groupBy / @groupOptions` | — | — |
| `@sortOptions / @sort / @order` | — | — |
| `@embedded` | no box or header | `false` |
| `@activeId / @revealActive` | highlighted row | — |

## Blocks

<:actions> <:search> <:item> <:group> <:selectionActions> <:empty> <:footer>

## States

Each has a picture on the card: Loading, Empty, Error.

## When it goes wrong

| Case | Rule |
|---|---|
| Long primary text | Primary and secondary text clamp to two lines each; the full text is on the record. |
