# Masked input

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Fixed-format values (time, codes, keys). The pattern shows faintly behind what you type; characters that don’t fit are rejected on the spot, with a short message.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `FormFields::FieldText @mask` | `app/components/form-fields/field-text.hbs` ✓ | [`public/ui-docs/form-fields.md`](../../../../public/ui-docs/form-fields.md) |

> Today `FormFields::FieldText` filters characters with the `apply-mask` modifier (`alpha`, `alphanumeric`, `email` character classes). Format masks with fixed parts (duration `03h 00m`, dates) are **new**: extend the same modifier rather than adding a second one.

![Masked input](img/masked-input.png)

The image shows, top to bottom: Empty, partial, complete.

## Options

| Option | Values | Default |
|---|---|---|
| `@mask` | pattern: 0 digit, a letter, * any; other characters are fixed | — |
| `@value` | unmasked value is what gets saved | — |
| `@placeholder` | shown when the pattern is not enough | — |

## States

Each has a picture on the card: Rejected character, Out of range.

## Rules

- Masks reject a character at once with a message; they never silently drop it.
- Save the unmasked value; show the masked one.
- Dates use the native date field, not a mask.
