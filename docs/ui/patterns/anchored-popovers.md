# Anchored popovers

> **Phase 4 spec, in force.** Used by the board's quick assign ([Task board card](../components/task-board-card.md)),
> the gantt link picker, row menus inside scrolling tables, and any picker inside a scroll container.

## The problem

A popover opened from inside a region that scrolls (board lanes scroll sideways, the gantt timeline, a table that
scrolls) is clipped by that region's `overflow`. Setting `overflow: visible` on the region fixes the clipping but
lets the whole page scroll sideways (seen on the canvas board).

## The rule

Popovers render outside the clipping context and position against their trigger:

1. **CSS anchor positioning** where supported: the trigger gets `anchor-name: --<name>`, the popover
   `position: fixed; position-anchor: --<name>` with `position-try-fallbacks` for flip above / align right.
2. **Fallback** (no anchor support): `AppUi::Dropdown`'s existing placement (`place-menu` modifier), which renders
   the menu in a fixed layer and computes its position.
3. In both cases the popover's left edge is **clamped** to the viewport (`max(8px, min(anchor-left, 100vw -
   width - 8px))`), so it never causes horizontal page scroll.

**Built (aprom-5133):** `AppUi::Dropdown` uses the measured placement (2) for every browser, so there is one code
path: the menu is `position: fixed` at `--p4m-z-dropdown-menu` (above sticky bars), placed by `menuPosition` (`app/utils/ui/menu-placement.js`)
with the clamp of (3), and corrected when an ancestor has a `transform` (which moves a fixed element's origin). It
closes on Esc (focus returns to the trigger), outside click, opening another dropdown, and a scroll that takes
the trigger out of view; other scrolls place the menu again, and none closes it in the first 300 ms after it opens
(the phone scrolls a tapped trigger into view).
CSS anchor positioning (1) can replace the measurement later without changing the component's arguments.

Closing, focus and keyboard follow the menu rules in [overlays and modals](overlays-and-modals.md). Scrolling
the region places the popover again, and closes it once its trigger has left the viewport.

## Quick assign (board)

Clicking the assignee avatar on a card opens the assignee picker anchored to it: search, "Assign to me", the
project members with avatars, "Unassigned". Choosing saves at once (toast with Undo) and closes the picker.
The card does not open its quick view when the avatar is clicked.
