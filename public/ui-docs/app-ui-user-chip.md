## Overview

`AppUi::UserChip` is an avatar followed by the user's name, as the issue list shows the assignee. The name links to the user page with `@linked`. It works for people and agents.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @user | Object | none | The user record: `id`, `name` and optionally `type` |
| @size | String | none | The avatar size: `xs`, `s` (or `sm`), `m`, `ml`, `l` |
| @linked | Boolean | false | Link the name to the user page |

## Blocks

None.

## Events

| Callback | Payload |
|---|---|
| none | none |

## Do and Avoid

- A long name cuts off with an ellipsis and shows in full as the tooltip; the avatar never shrinks.
- Avoid putting a second name label beside it.
