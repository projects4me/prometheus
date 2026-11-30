## Overview

`AppUi::Callout` is an inline message that belongs to a section: a form error summary, a warning inside a modal, a tip. It replaces the `.callout` and `.alert` classes. It sits in the page flow, never floats, and takes the full width of its container.

- **Variants**: `info` (default), `warning`, `danger` and `success`. Each uses the status pair of its tone: the tinted background, and the colour of the icon and the left edge. Anything else is `info`. `danger` is announced at once (`role="alert"`), the others politely (`role="status"`).
- **Title**: `@title` is an optional bold first line.
- **Message**: the default block. It can hold text, links and code.
- **Actions**: the `actions` block holds buttons. They sit on the right and drop below the text on narrow widths.
- **Dismiss**: pass `@onDismiss` and a close button shows. Without it there is none. The page decides what dismissing does (usually clearing the message).
- **Long text**: wraps anywhere.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @variant | String | info | info, warning, danger or success |
| @title | String | none | Optional bold first line |

## Blocks

| Block | Meaning |
|---|---|
| default | The message |
| actions | Buttons on the right |

## Events

| Callback | Payload |
|---|---|
| @onDismiss | none; called when the close button is clicked |

## Do and Avoid

- Use a callout for guidance or a result that belongs to a section. Use a toast for something that just happened and a banner for an ongoing condition.
- Pick the variant by meaning, not by colour.
- Don't write `.callout` or `.alert` markup in new templates.
