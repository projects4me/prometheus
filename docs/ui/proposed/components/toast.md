# Toast

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** New component · **Phase 4 change:** New component

Brief confirmation of something that just happened. Floats bottom-right (bottom on phones), never moves the page, leaves after 5 seconds unless it holds an action.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Toast` | **new** | — |

> Today toasts come from Messenger ("air" theme) through the notifications service. `AppUi::ToastUi` is the **rich-text editor wrapper**, not a toast: name the new component `AppUi::Toast` and keep the two apart. Replacing Messenger is part of this component's issue.

![Toast](img/toast.png)

The image shows, top to bottom: Kinds.

## Options

| Option | Values | Default |
|---|---|---|
| `kind` **NEW** | ok \| err \| info | `ok` |
| `text` **NEW** | one sentence | — |
| `action` **NEW** | label + action (Undo, Retry) | — |
| `duration` **NEW** | ms; sticky while it has an action | `5000` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## When it goes wrong

| Case | Rule |
|---|---|
| Long message | Wraps onto more lines inside its 360px width. |
| Several at once | Stack upward, three at most; the oldest leaves first. |

## Rules

- Replaces the messenger library.
- Errors that need a decision use a modal; field errors stay inline.
