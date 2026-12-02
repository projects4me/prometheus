## Overview

`AppUi::EmptyState` is the message a box or list shows when there is nothing to show. It matches the QuickList empty state: grey text, an info icon and an action stacked under the message. QuickList and AppUi::DataTable use it for their default empty state. Extra attributes go on the outer element.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @icon | String | info-circle | An icon name |
| @message | String | none | The text, already translated |
| @title | String | none | A short bold heading above the message |

## Blocks

- action: a link or button, such as `<AppUi::Button @variant="link" />`, shown below the message.

## Events

| Callback | Payload |
|---|---|
| none | none |

## Do and Avoid

- Use it inside a box body for new empty states.
- Pass a translated message.
- Avoid drawing an empty state by hand in a page.
