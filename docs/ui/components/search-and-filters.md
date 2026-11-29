# Search and filters

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Query bar with a visual builder and saved searches. Applied conditions show as removable chips.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `EzSearch` | `app/components/ez-search/index.hbs` ✓ | [`public/ui-docs/ez-search.md`](../../../../public/ui-docs/ez-search.md) |
| `EzSearchCompact` | `app/components/ez-search-compact/index.hbs` ✓ | — |
| `SavedSearch::CompactBar` | `app/components/saved-search/compact-bar.hbs` ✓ | — |

![Search and filters](img/search-and-filters.png)

The image shows, top to bottom: Default; Narrow (icon-only controls).

## Options

| Option | Values | Default |
|---|---|---|
| `@schema / @query` | fields and the current query | — |
| `@baseQuery` | ANDed in, never shown | — |
| `@savedSearches / @activeSavedSearchId` | — | — |
| `@onApply / @onSave / @onUpdateSavedSearch` | actions | — |
| `@narrow` | true \| false \| follows its own width | `auto` |
| `@linear (compact)` | one row, no chips | `false` |

## States

Each has a picture on the card: Parse error, Saved search edited.

## When it goes wrong

| Case | Rule |
|---|---|
| Long query | The query cuts off with “…” while unfocused and shows in full when focused. |
