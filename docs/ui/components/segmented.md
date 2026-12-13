# Segmented

> **Phase 4 spec, in force.** See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Actions · **Phase 4 change:** New

A switch between two or more options, such as the Project and People views of the Threads page. It is not `AppUi::Tabs`: it has no panes, it only changes what the page shows.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Segmented` | `app/components/app-ui/segmented.hbs` ✓ | [`public/ui-docs/app-ui-segmented.md`](../../../public/ui-docs/app-ui-segmented.md) |

## Options

| Option | Values | Default |
|---|---|---|
| `@options` | `[{ value, label, icon?, route? }]` | required |
| `@label` | text of a field label row above the control, linked to the radiogroup with `aria-labelledby`; same label style as `FormFields::Field*` | — |
| `@value` | the selected option's value | — |
| `@onChange` | action, called with the value | — |

## Behaviour

- A bordered row of options with square edges; the selected option is on the muted surface.
- Rendered as a `radiogroup`; the selected option has `aria-checked="true"` and takes the tab stop.
- Arrow keys, Home and End move to an option and select it.
- An option with `route` renders as a `LinkTo` and follows the link instead of calling `@onChange`.
- Taps are 44px at 860px and below.

## When it goes wrong

| Case | Rule |
|---|---|
| Too many options for the width | Past five options use a Select instead. |
| `@onChange` is asynchronous | Arrow keys select on focus (radio pattern), so the consumer keeps the latest call and restores the previous value on failure. |
| Existing `.seg` / `.btn-group` markup | `AppUi::Segmented` replaces `.seg` where screens are restyled; new screens use the component. |
