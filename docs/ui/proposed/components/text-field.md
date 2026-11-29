# Text field

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Single-line input with its label above. The error shows after you first leave the field, in space already reserved, so nothing moves.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `FormFields::FieldText` | `app/components/form-fields/field-text.hbs` ✓ | [`public/ui-docs/form-fields.md`](../../../../public/ui-docs/form-fields.md) |

![Text field](img/text-field.png)

The image shows, top to bottom: Default, required, with info and counter.

## Options

| Option | Values | Default |
|---|---|---|
| `@value / @label` | string | — |
| `@required` | boolean | `false` |
| `@placeholder` | string | — |
| `@type` | text \| email \| number \| password … | `text` |
| `@length / @lengthRequired` | max length / n/max counter | — |
| `@readonly` | boolean | `false` |
| `@info` | tooltip on the ⓘ | — |
| `@validate + @message` | on blur; shown after first blur | — |
| `@data-field` | model.field (ACL and error id) | `required` |
| `@aclContext` | hides the field when denied | — |

## States

Each has a picture on the card: Focus, Error, Read only, Disabled.

## When it goes wrong

| Case | Rule |
|---|---|
| Very long value | The input scrolls its text; the field never grows wider than its column. |
| Long label and error in a narrow column | Label and message wrap. The input keeps its height. |

## Rules

- Labels sit above inputs (no floating labels). Help is an ⓘ tooltip, never text under the field.
- Phones: inputs are 44px tall.
