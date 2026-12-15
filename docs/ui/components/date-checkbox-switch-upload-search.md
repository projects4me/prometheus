# Date, checkbox, switch, upload, search

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

The smaller form controls.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `FieldDate` | `app/components/form-fields/field-date.hbs` ✓ | — |
| `FieldDayMonth` | `app/components/form-fields/field-day-month.hbs` ✓ | — |
| `FieldCheckbox` | `app/components/form-fields/field-checkbox.hbs` ✓ | — |
| `FieldSwitch` | `app/components/form-fields/field-switch.hbs` ✓ | — |
| `FieldUpload` | `app/components/form-fields/field-upload.hbs` ✓ | — |
| `FieldSearch` | `app/components/form-fields/field-search.hbs` ✓ | — |

![Date, checkbox, switch, upload, search](img/date-checkbox-switch-upload-search.png)

The image shows, top to bottom: Date (native picker); Day and month (no year); Checkbox; Switch; Upload; Search.

## Options

| Option | Values | Default |
|---|---|---|
| `FieldDate @value / @update` | YYYY-MM-DD | — |
| `FieldDate @minDate / @maxDate` | ISO date | — |
| `FieldDayMonth @value` | DD-MM | — |
| `FieldCheckbox @checked @label @disabled @size` | sm | — |
| `FieldSwitch @checkedValue @size` | sm \| md \| lg | `md` |
| `FieldSwitch @label @info` | text; with `@label` the switch sits in a row with its label (which names it) and an optional info icon whose tooltip is `@info` | none: the switch alone |
| `FieldUpload @uploadFile` | ready \| drag \| uploading | `ready` |
| `FieldSearch @onInput` | debounced 200ms | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long checkbox label | The label wraps; the box stays on the first line. |
| Long switch label | The label wraps anywhere; the switch keeps its size at the end of the row. |

## Markup (restyled)

Each field sits in its own root class: `.field-date` (shared frame with `FieldDayMonth`: label row, info icon, reserved message line), `.field-checkbox` (own box and check mark, hidden native input), `.field-switch` (native checkbox, state exposed by the input; with `@label`, inside a `.field-switch-row` with the label and info icon), `.field-upload` (dashed zone with ready, active and uploading states) and `.field-search` (icon inside one bordered box). awesome-bootstrap-checkbox is no longer used by these fields.
