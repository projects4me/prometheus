# Button

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Actions · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle + new options

Every clickable action. AppUi::Button wraps the ACL check and disables itself while an async action runs, so a double click never sends twice.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Button` | `app/components/app-ui/button.hbs` ✓ | — |
| `.btn` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

![Button](img/button.png)

The image shows, top to bottom: Variants; Sizes; With icons; Full width (forms on phones).

## Options

| Option | Values | Default |
|---|---|---|
| `variant` | default \| primary \| success \| danger \| danger-solid \| link \| ghost | `default` |
| `size` | md \| sm \| xs | `md` |
| `icon` | icon name | — |
| `iconOnly` | boolean; needs aria-label | `false` |
| `@onClick` | action, may be async | `required` |
| `@aclContext` | module.action | — |
| `@disableOnEmpty + @content` | disabled while content is empty | `false` |
| `@disableOnSuccess` | stays disabled after success | `false` |
| `fullWidth` | boolean, full width (renders the `app-ui-button--block` class) | `false` |
| `busy` **NEW** | set automatically while @onClick runs | `false` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## States

Each has a picture on the card: Focus, Busy (async click running), Disabled, Hidden by ACL.

## When it goes wrong

| Case | Rule |
|---|---|
| Long label in a toolbar | Buttons never wrap their label. The row wraps instead; in a fixed slot the label cuts off with “…” and a tooltip. |
| Narrow container | Actions wrap to a new line, primary first. On phones form actions go full width in a fixed bar. |
| Icon only | Always an aria-label that names the object, plus a tooltip. |

## Rules

- One primary button per region.
- Destructive actions use danger; irreversible ones open a ConfirmDialog first.
- Phones: 44px tall, 36px for small buttons inside dense rows.
