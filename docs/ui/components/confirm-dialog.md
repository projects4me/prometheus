# Confirm dialog

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Overlays · **Today:** New component · **Phase 4 change:** New component

Confirms a destructive action. The worst cases (delete a workspace or project) ask you to type the name.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Modal @tone=danger` | `app/components/app-ui/modal.hbs` ✓ | [`public/ui-docs/modal.md`](../../../../public/ui-docs/modal.md) |

> A variant of `AppUi::Modal` (`@tone="danger"`), not a separate component.

![Confirm dialog](img/confirm-dialog.png)

The image shows, top to bottom: Simple; Type the name.

## Options

| Option | Values | Default |
|---|---|---|
| `title` **NEW** | names the object | — |
| `text` **NEW** | what will happen | — |
| `confirm` **NEW** | verb + object, e.g. Delete workspace | `Delete` |
| `typeName` **NEW** | name to type before confirm enables | — |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.
