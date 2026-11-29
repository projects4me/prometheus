# Inline editable

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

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
| `@emptyText` | string | `Not set` |
| `@onSave` | async | — |
| `@validate + @message` | — | — |
| `@submitOnEnter` | boolean | `false` |
| `@aclContext` | edit only when allowed | — |

## States

Each has a picture on the card: Empty, Editing, Saving, Error.
