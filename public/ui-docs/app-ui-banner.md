## Overview

`AppUi::Banner` is a floating message about an ongoing condition: the timezone prompt, "new data is available". It floats under the header over the content and never pushes the page; on phones it sits at the bottom. It replaces the Messenger prompts.

Post banners through the **banners service**, never by rendering the component: `banners.show({ kind, text, actions, dismissible, key })`. `AppUi::BannerHost`, rendered once in the application template, draws the current one.

- **Kinds**: `warn` (a warning icon), `info` and `err`. `warn` and `info` are announced politely (`role="status"`), `err` at once (`role="alert"`). Anything else is `warn`.
- **One at a time**: the most serious banner shows (`err`, then `warn`, then `info`), and the newest of equals. The others wait and show when the current one leaves.
- **Leaving**: a banner stays until the user acts or closes it. An action's handler decides whether it leaves: call `banner.dismiss()`, or `banners.close(banner)` when "no" should also keep it from coming back. The close button does the latter. A banner with a `key` the user closed is not shown again this session.
- **Text**: one or two sentences, always shown as text: markup in it shows as characters. Long text wraps anywhere.
- **Updating**: `show()` returns the banner; `banner.update({ … })` changes it in place (for example to an error after a failed action) and `banner.dismiss()` takes it off. Empty text shows nothing and returns `null`.
- **Keyboard**: the actions and the close button are buttons in the tab order; Enter and Space run them.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @kind | String | warn | warn, info or err |
| @text | String | none | The message; always shown as text |
| @actions | Array | none | Up to two `{ label, onAction }`; labels already translated |
| @dismissible | Boolean | true | Whether the banner has a close button |

## Blocks

None.

## Events

| Callback | Payload |
|---|---|
| @onClose | none; called when the close button is clicked |

## Do and Avoid

- Post through the banners service; don't render `AppUi::Banner` in a template.
- Use a banner for an ongoing condition. Use a toast for something that just happened.
- Give at most two actions, and keep a failed action's banner up with `banner.update`.
- Don't use a banner for static guidance that is part of the page: that is a callout.
