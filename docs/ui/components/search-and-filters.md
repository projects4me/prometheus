# Search and filters

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Query bar with a visual builder and saved searches. Applied conditions show as removable chips.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `EzSearch` | `app/components/ez-search/index.hbs` ✓ | [`public/ui-docs/ez-search.md`](../../../public/ui-docs/ez-search.md) |
| `EzSearchCompact` | `app/components/ez-search-compact/index.hbs` ✓ | — |
| `SavedSearch::CompactBar` | `app/components/saved-search/compact-bar.hbs` ✓ | — |

![Search and filters](img/search-and-filters.png)

The image shows, top to bottom: Default; Narrow (icon-only controls).

**Built (aprom-5141):** BEM class names (`ez-search__toolbar`, `ez-search-bar__menu`, `ez-search-chip`, `ez-search-group__*`, `ez-search-condition__*`, `ez-search-compact__*`), tokens only, no legacy classes. The suggestion menu is styled like the dropdown menu and flips to the right edge and above through `place-menu`; the builder's condition row is a CSS grid.

**Narrow (aprom-5516):** in a narrow box the toolbar is one row of equal `--p4m-tap` controls, centre-aligned: saved searches (icon), the field (takes the rest), builder toggle, Search. Clear is an icon-only × inside the field's end, shown only while there is query text; wide keeps the Clear button.

**Narrow suggestions (aprom-5530):** the host passes `@menuAnchor` (a selector of its toolbar row) to the search bar, and the suggestion menu then has the row's left and right edges and opens below it (above when there is no room). Without it the menu follows the input. Options keep the 44px row height and wrap long values.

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
