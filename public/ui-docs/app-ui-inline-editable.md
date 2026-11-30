## Overview

`AppUi::InlineEditable` edits a value in place: click (or Enter/Space on the focused value), type, Enter saves, Esc cancels. The display surface shows the field frame's border and a pencil hint on hover and keyboard focus, so it reads as the control it turns into.

- **Empty**: with `@label` or `@emptyText` set, an empty value shows the label and the empty text (default "Not set") in muted colour.
- **Saving**: the row is dimmed and locked while `@onSave` runs.
- **Error**: pass `@message` from `@validate`; the field inside the `edit` block draws the danger border and message line.
- **Permissions**: `@aclContext` (or `@disabled`) decides whether the value can be edited at all.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @value | Any | none | The committed value |
| @label | String | none | Names the field in the empty state |
| @emptyText | String | Not set | Shown when the value is empty |
| @onSave | Async function | none | Called with the draft; stays in edit mode if it throws |
| @validate | Async function | none | Called before saving; set `@message` to block the save |
| @message | String | none | The current validation message |
| @onClearMessage | Function | none | Called when the message should be dismissed |
| @submitOnEnter | Boolean | true | Enter saves (never in a text area or rich-text editor) |
| @aclContext | String | none | Edit only when allowed |
| @disabled | Boolean | false | Never editable |

## Blocks

| Block | Meaning |
|---|---|
| display | Read-only content |
| edit | The field; yields the draft value, update callbacks, `commit(value)` (sets the draft and saves at once, for a select or date that saves on change) and keydown handler |

## Events

None; use `@onSave`.
