# Text area

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle + new options

Multi-line text that grows with its content up to 320px, then scrolls.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `FormFields::FieldTextArea` | `app/components/form-fields/field-text-area.hbs` ✓ | — |

![Text area](img/text-area.png)

The image shows, top to bottom: Default.

## Options

| Option | Values | Default |
|---|---|---|
| `@value / @label` | string | — |
| `@required` | boolean | `false` |
| `@placeholder` | string | — |
| `grow` **NEW** | to 320px, then scrolls | `on` |
| `@validate + @message` | — | — |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## When it goes wrong

| Case | Rule |
|---|---|
| Unbroken text | Long words wrap anywhere inside the box. |
