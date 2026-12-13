# Side panel

> **Phase 4 spec, in force.** See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Overlays · **Today:** Extracted from `Issue::QuickView` · **Phase 4 change:** New component (aprom-5571)

The surface beside a board, a chart, a list or a calendar: it floats over the right side, docks as a column when
pinned, and is a peek bar then a full sheet on phones. `Issue::QuickView` renders inside it; the calendar's day list is
next. It looks and behaves exactly like the quick view did before the extraction.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::SidePanel` | `app/components/app-ui/side-panel.js`; pin storage in `app/utils/app-ui/side-panel-pin.js` | [`public/ui-docs/app-ui-side-panel.md`](../../../public/ui-docs/app-ui-side-panel.md) |

## Options

| Option | Values | Default |
|---|---|---|
| `@pinKey` | browser key of the pin choice, one per kind of panel | none (not remembered) |
| `@pinned` | boolean, overrides the stored choice | the stored choice |
| `@peek` | boolean: phones show the peek bar before the sheet | `true` |
| `@labelledBy` / `@label` | the dialog's accessible name | none |
| `@testHook` | adds the caller's `data-test-<hook>*` selectors on the parts the panel draws | none |
| `@onClose`, `@onPinChange(pinned)`, `@onKeydown(event)` | actions | none |

## Blocks

`<:peek>` (the bar's content), `<:header as |panel|>` (yields `togglePin`, `isPinned`, `isNarrow`, `layout`,
`closeOrBack`, `close`; the caller draws its buttons with `AppUi::Button` ghost, icon-only, `aria-label`, `aria-pressed`
on pin), `<:above>` (optional, above the header), `<:body>` (scrolls), `<:footer>` (optional).

## Layouts

| Layout | When | Look |
|---|---|---|
| floating | over 860px, not pinned | 440px over the right side of the caller's container, starting below the app header, `--p4m-shadow-2`, `--p4m-z-dropdown-raised` (above the page's search bars); nothing moves |
| pinned | over 860px, pinned | a 440px column of the caller's flex row; the page reflows |
| sheet | 860px and below | at the end of the body: the peek bar above the phone tab bar, then a full-screen sheet (`--p4m-z-modal`) |

## Rules

- The floating panel always starts below the fixed app header (`--p4m-shell-header-height` from the top of its
  containing block, the app wrapper on a page with no positioned container). A caller whose `position: relative`
  container already starts below the header (the Gantt's `.gantt-container`, Component Library stages) sets
  `--app-ui-side-panel-inset-block-start: 0` on it. Pages never move the panel in their own stylesheet (aprom-5659).
- For the pinned column the caller's container is a flex row.
- Esc closes unless a field took it; in the sheet, close and Esc go back to the peek bar.
- Focus moves in on open (the caller puts `{{autofocus}}` on its title) and back to the opener on close.
- One overlay at a time (principle 4): don't open a modal over a floating side panel's own content without closing it.
