## Overview

`AppUi::Box` is the container of every page section: a bordered card with a 2px line on top in the colour of its variant (design-system D5). Use it for new boxes. Each part renders only when its block is given. Extra attributes go on the outer element.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @variant | String | primary | `primary`, `default`, `info`, `success`, `warning` or `danger` |
| @listView | Boolean | false | adds the `list-view` hook of list page boxes |
| @noPadding | Boolean | false | removes the body padding, for tables and lists |
| @collapsed | Boolean | false | hides the body and footer |
| @loading | Boolean | false | dims the box under a spinner and sets `aria-busy` |
| @error | String | none | shows the message as an alert line under the header |

## Blocks

- header: the header content, usually `<h3 class="box-title">`.
- tools: icon buttons, placed on the right of the header. A long title wraps; the tools keep their width on the right.
- top: content between the header and the body, such as `AppUi::ListToolbar`.
- body: the box body.
- bottom: content between the body and the footer, such as a bottom `AppUi::ListToolbar`.
- footer: the box footer.

## Events

| Callback | Payload |
|---|---|
| none | none |

## Do and Avoid

- Use it for every new box.
- Put the empty state in the body with `AppUi::EmptyState`.
- Avoid custom containers and legacy `.box*` classes.
