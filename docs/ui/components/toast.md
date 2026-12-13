# Toast

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** New component · **Phase 4 change:** New component

Brief confirmation of something that just happened. Floats bottom-right (bottom on phones), never moves the page, leaves after 5 seconds unless it holds an action.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Toast` | `app/components/app-ui/toast.hbs` ✓ (drawn by `AppUi::ToastHost`, posted through `services/toasts.js`) | [`public/ui-docs/app-ui-toast.md`](../../../public/ui-docs/app-ui-toast.md) |

> `AppUi::Toast` landed in aprom-5119: the toasts service (`show()`, or `postToast` for a translated message) holds the list, `AppUi::ToastHost` in the application template draws it, and `AppUi::Modal` moves the host into the open dialog so toasts show above it. The notifications service and `postToast` post to it; the direct `new Messenger().post` callers move in their own issues, and Messenger is removed after them. `AppUi::ToastUi` is the **rich-text editor wrapper**, not a toast: keep the two apart.

![Toast](img/toast.png)

The image shows, top to bottom: Kinds.

## Options

| Option | Values | Default |
|---|---|---|
| `kind` **NEW** | ok \| err \| info | `ok` |
| `text` **NEW** | one sentence | — |
| `action` **NEW** | label + action (Undo, Retry): `@actionLabel` + `@onAction` | — |
| `reference` | a correlation id: shows a copyable "Reference: …" line under the message (aprom-5609) | — |
| `duration` **NEW** | ms, paused on hover and focus; `0`, an error or an action keeps it until closed | `5000` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## When it goes wrong

| Case | Rule |
|---|---|
| Long message | Wraps onto more lines inside its 360px width. |
| Long action label | Action labels are short verbs (Undo, Retry). A longer one shrinks and wraps within 30% of the toast; the message keeps its width and the close button stays inside. |
| Several at once | Stack upward, three at most; the oldest leaves first. |

## Rules

- Replaces the messenger library.
- Errors that need a decision use a modal; field errors stay inline.
