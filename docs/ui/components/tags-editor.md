# Tags editor

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Edits a record’s tags in a modal; rename, merge or delete a tag for the whole project.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `Tags::EditModal` | `app/components/tags/edit-modal.hbs` ✓ | [`public/ui-docs/tags-edit-modal.md`](../../../public/ui-docs/tags-edit-modal.md) |
| `Tags::RenamePanel` | `app/components/tags/rename-panel.hbs` ✓ | — |

![Tags editor](img/tags-editor.png)

The image shows, top to bottom: Edit tags.

## Options

| Option | Values | Default |
|---|---|---|
| `@projectId / @relatedTo / @relatedId` | issue \| conversationroom | `required` |
| `@onSaved / @onClose` | — | — |

## Classes

`Tags::EditModal`: the modal container class `.tags-edit-modal` is passed as `@containerClass`; parts `__error`, `__chips`, `__chip`, `__rename` and `__empty`. `Tags::RenamePanel`: root `.tags-rename-panel` with parts `__title`, `__usage`, `__message`, `__actions` and `__delete`. Messages are `AppUi::Callout`, buttons are `AppUi::Button`; no `alert`, `callout`, `btn` or `text-*` classes.
