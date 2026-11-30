# Inline editable

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

A value edited in place: click, type, Enter saves, Esc cancels.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::InlineEditable` | `app/components/app-ui/inline-editable.hbs` ✓ | — |

![Inline editable](img/inline-editable.png)

The image shows, top to bottom: Display.

## Options

| Option | Values | Default |
|---|---|---|
| `@value / @label` | — | — |
| `@emptyText` | string | `Not set` (translated, `components.inlineEditable.notSet`) |
| `@onSave` | async | — |
| `@validate + @message` | — | — |
| `@submitOnEnter` | boolean | `false` |
| `@aclContext` | edit only when allowed | — |

## States

Each has a picture on the card: Empty, Editing, Saving, Error.

| State | What shows |
|---|---|
| Display | The value; on hover or keyboard focus the surface takes the field frame's border and a pencil hint (only when the user may edit) |
| Empty | The label and the empty text in muted colour |
| Editing | The field in the `edit` block with save and cancel icon buttons |
| Saving | The row is dimmed and locked (`aria-busy`) until `@onSave` returns |
| Error | The field inside shows its own danger border and message line (`@message`); the toolbar stays aligned with the input |

Styles: `app/styles/components/app-ui/inline-editable.scss`; tokens only, no compat block. Test selector: `data-test-inline-editable-editing`.
