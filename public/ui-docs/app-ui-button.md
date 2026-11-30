## Overview

`AppUi::Button` is every clickable action. It wraps the ACL check and disables itself while an async `@onClick` runs, so a double click never sends twice. While it runs the button shows a spinner and sets `aria-busy`.

Related buttons sit in a **button group** (`.app-ui-button-group`); a group with `--segmented` and `is-selected` on the chosen button is a **segmented control** for choosing a view. It is not its own component: nothing in the app uses it in three places yet.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @variant | String | none | default, primary, success, danger, danger-solid, link or ghost. Without it the button adds no variant styling, so legacy `btn` classes still apply |
| @size | String | none | md, sm or xs |
| @icon | String | none | An AppUi::Icon name shown before the label |
| @iconOnly | Boolean | false | Compact button with no label; needs an `aria-label` |
| @fullWidth | Boolean | false | Full width |
| @onClick | Function | required | Action, may be async |
| @aclContext | String | none | `module.action`; the button is hidden when not allowed |
| @disableOnEmpty, @content | Boolean, any | false | Disabled while `@content` is empty |
| @disableOnSuccess | Boolean | false | Stays disabled after the action succeeds |
| @eventRequired | Boolean | false | Pass the click event to `@onClick` |

## Blocks

The default block is the label.

## Events

| Callback | Payload |
|---|---|
| @onClick | the click event when `@eventRequired`, otherwise none |

## Do and Avoid

- One primary button per region; destructive actions use danger, and irreversible ones open a confirm dialog first.
- Icon-only buttons always carry an `aria-label` that names the object.
- Buttons never wrap their label; the row wraps instead.
- Don't add `btn` classes to new templates; use `@variant` and `@size`.
