## Overview

`AppUi::Toast` is a brief floating message about something that just happened ("Issue moved to In Review"). It replaces the Messenger library. It is not `AppUi::ToastUi`, the rich-text editor.

Post toasts through the **toasts service**, never by rendering the component: `toasts.show({ kind, text, duration, actionLabel, onAction })`, or `postToast(intl, key, type, values)` for a translated one. `AppUi::ToastHost`, rendered once in the application template, draws the list.

- **Kinds**: `ok` (a check icon), `err` (a cross icon) and `info` (an info icon). The Messenger names `success` and `error` are accepted; anything else is `info`. `ok` and `info` are announced politely (`role="status"`), `err` at once (`role="alert"`).
- **Leaving**: `ok` and `info` toasts leave after 5 seconds (`duration`); the timer pauses while the pointer or focus is on the toast. Error toasts, toasts with an action and a duration of `0` stay until they are closed. Every toast has a close button.
- **Text**: one sentence, always shown as text: markup in it, a SafeString included, shows as characters. Long text wraps anywhere inside the 360px width.
- **Action label**: a short verb (Undo, Retry). A longer label shrinks and wraps within 30% of the toast, so the message keeps a readable width and the close button stays inside.
- **Several at once**: they stack upward from the bottom-right corner (bottom, full width, on phones), newest at the bottom, three at most; the oldest leaves first.
- **Above a modal**: `AppUi::Modal` moves the toast layer into the topmost open dialog, so a toast posted while a modal is open shows above it and its buttons work. It goes back to `body` when the last modal closes.
- **Updating**: `show()` returns the toast; `toast.update({ … })` changes it in place (a new text or duration restarts its timer) and `toast.dismiss()` takes it off. Empty text shows nothing and returns `null`.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @kind | String | ok | ok, err or info (success, error and danger are accepted) |
| @text | String | none | The message, one sentence; always shown as text |
| @duration | Number | 5000 | Milliseconds before it leaves; 0 keeps it. Ignored for errors and toasts with an action, which stay |
| @reference | String | none | A reference to quote when reporting the problem (an API correlation id): a copyable "Reference: …" line under the message. `postApiErrorToast(toasts, intl, key, error)` passes it from a failed API call |
| @actionLabel | String | none | The text of its one button (Undo, Retry), already translated; shown only with @onAction |

## Blocks

None.

## Events

| Callback | Payload |
|---|---|
| @onAction | none; called when the action button is clicked, then @onClose is called |
| @onClose | none; called when the close button is clicked or the timer runs out |

## Do and Avoid

- Post through the toasts service or `postToast`; don't render `AppUi::Toast` in a template.
- Keep the text to one short sentence and give it at most one action.
- Offer **Undo** for an action that can be undone, **Retry** for one that failed and can be tried again.
- Don't toast what the user can already see changed, unless the toast offers Undo.
- Errors that need a decision use a modal; field errors stay in the field's message line.
