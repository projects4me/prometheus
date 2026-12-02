# Data table

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Lists · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle + new options

Sortable, selectable, groupable list table. It reacts to its container's width ([Tables at narrow widths](../patterns/tables-on-phones.md)): at 700px or narrower `lo` columns hide; at 480px or narrower each row becomes a card: main column on top, the other columns as label/value pairs or a meta line, the actions on the right, and a sort bar replaces the header row.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::DataTable` | `app/components/app-ui/data-table.hbs` ✓ | [`public/ui-docs/data-table.md`](../../../public/ui-docs/data-table.md) |

![Data table](img/data-table.png)

The image shows, top to bottom: Sortable and selectable; Grouped by status.

## Options

| Option | Values | Default |
|---|---|---|
| `@columns` | [{key, label, sortable, sortKey, cell, class, subKey, role}] | — |
| `@rows` | records with id | — |
| `@sort / @order / @onSort` | key / asc \| desc | — |
| `@selectable + @selection` | Selection model | `false` |
| `@groupKey / @groupLabel` | collapsible groups with counts | — |
| `@depthKey / @isExpandable / @onToggle` | tree rows | — |
| `@hideHeader` | boolean | `false` |
| `column role` | main \| opt (meta line on phones) \| lo (hidden at ≤700px) \| end; else default | first column is main |
| `@isLoading` | skeleton rows | `false` |

The column role and `@isLoading` were added in aprom-5142.

## Blocks

<:cell> <:rowActions> <:moreActions> <:groupHeading> <:empty>

## States

Each has a picture on the card: Loading, Empty, Error.

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject, URL and name | Cells wrap anywhere; the table never scrolls sideways at desktop width. At 480px or narrower rows stack into cards. |
| Too many columns | Without stacking, the table box scrolls sideways inside itself; the page never does. |

## Rules

- Exactly one column is main. Columns marked opt join the meta line on phone cards; lo columns hide at a container width of 700px or less.
- Never load hasMany relations through rels; page or “load more” instead.
