# Select and relate fields

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

The only select. FieldRelate picks one related record; the relate type decides how options look.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Select` | `app/components/app-ui/select.hbs` ✓ | [`public/ui-docs/select.md`](../../../../public/ui-docs/select.md) |
| `FieldRelate` | `app/components/form-fields/field-relate.hbs` ✓ | — |
| `FieldRelateMulti` | `app/components/form-fields/field-relate-multi.hbs` ✓ | — |
| `FieldMultiSelect` | `app/components/form-fields/field-multi-select.hbs` ✓ | — |

![Select and relate fields](img/select-and-relate-fields.png)

The image shows, top to bottom: Closed; Open, searchable (relate-user); Multiple with create (@onCreate).

## Options

| Option | Values | Default |
|---|---|---|
| `@relateType` | relate-simple \| relate-user \| relate-actor \| relate-issue \| relate-issuepriority | `relate-simple` |
| `@options / @selected` | records | — |
| `@onchange` | action(selection) | `required` |
| `@searchEnabled / @search` | boolean / async loader | `false` |
| `@allowClear` | boolean | `false` |
| `@disabled` | boolean | `false` |
| `@multiple` | FieldRelateMulti | `false` |
| `@onCreate` | offers Add “text” when nothing matches | — |
| `@placeholder / @noMatchesMessage` | string | — |
| `@renderInPlace` | inside dialogs | `false` |

## States

Each has a picture on the card: No matches, Disabled, Error.

## When it goes wrong

| Case | Rule |
|---|---|
| Long option and value | Value and options cut off with “…” and show the full name as a tooltip. |
| Many chips | Chips wrap; the field grows taller, never wider. |

## Rules

- Never a bare <select> or <PowerSelect>; always FieldRelate with a relate type.
- Lists over 10 options are searchable.
