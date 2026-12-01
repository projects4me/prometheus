## Overview

`AppUi::Icon` is one icon. Every icon in the app goes through it.

It draws the Projects4Me line icon set (design system D3, `app/utils/icon-set.js`): icons on a 24-unit grid, shown at 16px (at the 14px base size) with a 1.8px stroke in `currentColor`, so an icon takes the colour of the text around it. The SVG sits inside an `i` element that keeps the classes `fa fa-<name>` (plus `fa-fw`, `fa-spin`, `fa-<size>`), because existing styles and tests select on them; the root class `app-ui-icon` hides the Font Awesome glyph. Font Awesome itself is removed in step 8 of the migration.

- **Name**: one of the set's names, which are today's Font Awesome 4 names (`users`, `cog`). A name that starts with `fa-` (built for the old markup) has the prefix removed, so `fa-users` gives the same icon. A few Font Awesome synonyms share a drawing (`trash-o` is `trash`, `warning` is `exclamation-triangle`).
- **Unknown name**: a name the set doesn't have draws a box with a question mark, carries `data-icon-unknown="true"` and logs a warning in development. Draw the icon in `app/utils/icon-set.js` and add its name to the list in `tests/integration/components/app-ui/icon-test.js`.
- **Label**: an icon that is the only content of a button or link needs `@label`. The icon is then not hidden, and holds a screen-reader-only span with the text; the SVG itself stays `aria-hidden`.
- **Test selector**: the `i` element carries `data-icon="<bare name>"` (`cog` for `fa-cog`, absent without a name). Select icons in tests with `[data-icon="cog"]` or `.app-ui-icon`, not with a Font Awesome class.
- **Extra attributes**: classes (`text-danger`, `pull-right`), a title, `data-test-*` selectors and modifiers such as `on` go on the `i` element. A passed `aria-hidden` replaces the default.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @name | String | none | The icon name (today's Font Awesome 4 names); a leading `fa-` is removed |
| @fixedWidth | Boolean | false | Adds `fa-fw`, a fixed width so icons line up in lists and menus |
| @spin | Boolean | false | Adds `fa-spin`, which rotates the icon |
| @size | String | none | `lg`, `2x`, `3x`, `4x` or `5x`, scaling the 16px icon; any other value is ignored |
| @label | String | none | The text read by assistive technology; without it the icon is `aria-hidden` |

The classes always come in the order `app-ui-icon fa fa-<name> fa-fw fa-spin fa-<size>`, then the passed classes. The icon scales with the font size of its element, so a style that sets `font-size` on the icon still sizes it.

## Blocks

None.

## Events

| Callback | Payload |
|---|---|
| none | none |

## Do and Avoid

- Use it for every icon instead of writing an `i` element with `fa` classes or an `svg` by hand.
- Pass the bare name; the `fa-` prefix is accepted only for names computed by older code.
- Give `@label` to an icon that stands alone in a control; leave it out when text next to the icon already says the same.
- Use `@fixedWidth` for icons stacked in a list or menu so the text lines up.
- Colour an icon through the text colour (`color`), never with `fill` or `stroke`.
- Avoid icons from any other set: a new icon is drawn in `app/utils/icon-set.js` in the same style (24-unit grid, round caps, outline first, `fill` only for solid variants).
