# Quick list

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Lists · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

A narrow list of records in a box, for side lists and list-and-detail screens. Loading, empty and error states built in.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `QuickList` | `app/components/quick-list/index.hbs` ✓ | [`public/ui-docs/quick-list.md`](../../../public/ui-docs/quick-list.md) |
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

## Toolbar

The toolbar puts the start block first, then Group at the start and Sort at the end of the remaining width; alone, each keeps its own side. In a container narrower than 384px (a container query on `quick-list__toolbar`, not a viewport breakpoint) the labels hide and Group and Sort become 36px-high icon buttons (icon + caret, at least 36px wide); the full text ("Group by: Status", "Sort: Title") stays in the `aria-label` and the tooltip.

## States

Each has a picture on the card: Loading, Empty, Error.

## When it goes wrong

| Case | Rule |
|---|---|
| Long primary text | Primary and secondary text clamp to two lines each; the full text is on the record. |

## Classes

Restyled in aprom-5144. Root `.quick-list` (a bordered card; `--embedded` drops the frame). Parts: `quick-list__header`, `__title`, `__tools`, `__count`, `__toolbar` (`-start`, `-menus`, `-option`, `-group`, `-sort`, `-label`), `__selection` (`-count`, `-actions`, `-clear`), `__select-all`, `__body`, `__items`, `__row`, `__group-section`, `__group-heading`, `__group-label`, `__group-count`, `__skeleton`, `__state`, `__pagination`. `QuickList::Item` is `.quick-list-item` (`__primary`, `__secondary`, `__leading`, `__body`, `__trailing`, `__wrap`; `--with-leading`, `--with-trailing`; state `is-active`). No `box`, `box-primary` or `badge` classes.
