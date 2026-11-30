# Link type picker

> **Phase 4 spec, in force** (aprom-5153). Written from the gantt screen spec; the canvas library has no card for it. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists, without a library entry · **Phase 4 change:** Restyle (tokens, `AppUi::Button`, `AppUi::Box`)

The small popover shown at the drop point of a drawn link: one radio per relation (blocks, splits into, relates to). Choosing one saves the link.

## Components

| Component | Where it is |
|---|---|
| `AppUi::GanttChart::LinkTypePicker` | `app/components/app-ui/gantt-chart/link-type-picker.hbs` ✓ |

## Options

| Option | Values | Default |
|---|---|---|
| `@source`, `@target` | the two issues | — |
| `@x`, `@y` | the drop point | — |
| `@onSelect` | called with the chosen relation | — |
| `@onCancel` | Esc or a click outside | — |

## Rules

- Fixed position, one overlay at a time; Esc and an outside click cancel.
- The relation list is `RELATIONS` in `link-type-picker.js`. "Is blocked by" and "Duplicates" are new and have their own issues.
