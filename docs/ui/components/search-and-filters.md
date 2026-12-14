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

**Narrow (aprom-5531):** in a narrow box the toolbar is one row: Saved Searches (icon only: `bookmark` filled and highlighted while a saved search is active, `bookmark-o` otherwise; the name is its title and aria-label and stays in the menu), the field (takes all the remaining width), builder toggle, Search and Clear, each an icon-only button with an aria-label. The Saved Searches trigger is icon + caret, 36px high and at least 36px wide; builder toggle, Search and Clear are fixed 36px squares, centre-aligned with the 36px input, with `--p4m-space-4` gaps. **Approved exception** to the 44px tap rule: the narrow search row uses 36px controls.

**Narrow, compact (aprom-5532):** EzSearchCompact measures its own box like EzSearch (below 560px, or `@narrow`) and adds `ez-search-compact--narrow`, in both the multi-row and the linear layout: Saved Searches (icon + caret, at least 36px wide, the name as title and aria-label), the input (the rest), Filter (icon only, keeping the condition-count badge), Search and Clear on one centre-aligned row (Filter, Search and Clear are fixed 36px squares); the chips stay below. The suggestion menu is anchored to that row.

**One row at every width (aprom-5734):** the full EzSearch toolbar is the same one centre-aligned row of 36px controls whatever the width (the rules are not tied to `ez-search--narrow`): saved trigger, input and query overlay 36px; builder, Search and Clear 36px squares; no label row or message gap pushes the input down. The only difference when not narrow: the saved trigger keeps the picked search's name (ellipsis, full name as title) and the Edited mark. The toolbar gap is 4px at every width. Stored-query errors show on their own rows under the toolbar, so the buttons never move; the builder area is unchanged.

**Linear at every width (aprom-5568):** `@linear` uses the same one centre-aligned row of 36px controls whatever the width (the narrow rules are shared with `ez-search-compact--linear`). Filter is an icon square with an aria-label. The only difference from narrow mode: when not narrow, the saved trigger keeps the saved search name (icon, name with ellipsis up to about 10rem, full name as title, caret). The multi-row layout is unchanged.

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
