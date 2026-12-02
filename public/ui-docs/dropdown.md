## Overview

`AppUi::Dropdown` is a button that opens a menu of actions. The menu is an **anchored popover**
(`docs/ui/patterns/anchored-popovers.md`): it is fixed to the window and placed against the button when it opens, so a
scrolling parent (a table, a board lane, the gantt) never clips it, and it sits on the dropdown layer
(`--p4m-z-dropdown-menu`). It lines up with the button's left edge (or right edge, see `@align`), flips to the other edge
at the window's left and right edges, opens above the button when there is no room below, and is clamped into the
window, so it never makes the page scroll sideways.

It closes on a second click of the button, a click outside, Escape (the focus goes back to the button), a scroll
that takes the button out of view, or opening another dropdown: only one is open at a time. Other scrolls place the
menu against the button again, and none closes it in the first 300 ms after it opens. The arrow keys move the focus
between the items.

The menu is 200–320px wide; longer labels cut off with "…". Over 320px tall it scrolls inside itself. Rows are the
tap height. A selected item (`is-selected`, or the older `active`, or `aria-selected="true"`) shows accent text and a
check, with no fill.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `@align` | `auto`, `start`, `end` | `auto` | The preferred edge: `start` (and `auto`) put the menu's left edge on the button's left edge, `end` aligns the right edges. The menu flips to the other edge when it doesn't fit and the other side has more room. It measures again on window resize while open |
| `@isPrimary` | boolean | `false` | Renders the button in the primary variant (`app-ui-button--primary`) instead of the default one |
| `@title` | string | none | Title and accessible label of the button, for icon-only buttons |
| `...attributes` | HTML attributes | none | Applied to the root `.app-ui-dropdown` element |

## Blocks

| Block | Yields | Meaning |
|---|---|---|
| `:button` | nothing | The content of the button; the caret icon is added after it |
| `:content` | nothing | The menu items. Each direct child (a `button` or `a`) is styled as a menu row; an `hr` is a divider |

## Events

| Callback | Payload |
|---|---|
| none | The dropdown has no callbacks. The demo logs open and close by watching the menu, and item choices from its own handlers |

## Classes and test selectors

| Element | Class | Test selector |
|---|---|---|
| Root | `.app-ui-dropdown`, `.is-open` while open, `.app-ui-dropdown--end` / `--up` when it flipped | your own `data-test-*` through `...attributes` |
| Button | `.app-ui-dropdown__trigger` (on `app-ui-button`) | `[data-test-dropdown-trigger]` |
| Menu | `.app-ui-dropdown__menu`, `.is-open` while open | `[data-test-dropdown-menu]` |

## Do and Avoid

### Do

- Make every menu item a direct child of the `:content` block: the row styles apply to direct children only.
- Mark the selected item with `is-selected` (or `aria-selected`) and a check icon.
- Give a row whose label may be cut off a `{{tooltip}}` with the full label.
- Leave `@align` on `auto`; set `start` or `end` when the menu should prefer one edge (ezSearch's Saved Searches
  uses `start`).

### Avoid

- Do not set `left`, `right`, `top` or `position` on `.app-ui-dropdown__menu`: the component places it.
- Do not restyle `.app-ui-dropdown__menu` in a page or feature: every menu shares it. Change the shared look in
  `components/app-ui/dropdown.scss` only.
- Do not wrap items in extra elements, they lose the row styles.
- Do not put a dropdown inside an element with a CSS `transform` animation running while it is open: the menu is
  placed when it opens.
