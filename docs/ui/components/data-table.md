# Data table

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Lists · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle + new options

Sortable, selectable, groupable list table. Below 860px each row becomes a card: main column on top, optional columns hidden, the last column on the right.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::DataTable` | `app/components/app-ui/data-table.hbs` ✓ | [`public/ui-docs/data-table.md`](../../../../public/ui-docs/data-table.md) |

![Data table](img/data-table.png)

The image shows, top to bottom: Sortable and selectable; Grouped by status.

## Options

| Option | Values | Default |
|---|---|---|
| `@columns` | [{key, label, sortable, sortKey, cell, class, subKey}] | — |
| `@rows` | records with id | — |
| `@sort / @order / @onSort` | key / asc \| desc | — |
| `@selectable + @selection` | Selection model | `false` |
| `@groupKey / @groupLabel` | collapsible groups with counts | — |
| `@depthKey / @isExpandable / @onToggle` | tree rows | — |
| `@hideHeader` | boolean | `false` |
| `column class` **NEW** | main \| opt (hidden on phones) \| end | — |
| `@isLoading` **NEW** | skeleton rows | `false` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## Blocks

<:cell> <:rowActions> <:moreActions> <:groupHeading> <:empty>

## States

Each has a picture on the card: Loading (NEW), Empty, Error.

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject, URL and name | Cells wrap anywhere; the table never scrolls sideways at desktop width. Below 860px rows stack into cards. |
| Too many columns | Without stacking, the table box scrolls sideways inside itself; the page never does. |

## Rules

- Exactly one column is main. Columns marked opt disappear on phones.
- Never load hasMany relations through rels; page or “load more” instead.
