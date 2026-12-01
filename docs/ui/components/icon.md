# Icon

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Foundations · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle

The only way to draw an icon. Decorative icons are hidden from screen readers; an icon that carries meaning on its own gets a label.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Icon` | `app/components/app-ui/icon.hbs` ✓ | [`public/ui-docs/app-ui-icon.md`](../../../public/ui-docs/app-ui-icon.md) |

> D3 chose our own SVG line icons (aprom-5115): the set is `app/utils/icon-set.js`, 16px at the 14px base size, 1.8px stroke, `currentColor`, with today's Font Awesome 4 names so no caller changes. The SVG is drawn inside the `<i class="fa fa-<name>">` element callers already style and select on; Font Awesome stays loaded for anything outside `AppUi::Icon` until step 8 of the migration. Tests select an icon by `[data-icon="<bare name>"]` (or `.app-ui-icon`), never by a Font Awesome class.

![Icon](img/icon.png)

The image shows, top to bottom: Sizes; Spinning (loading); Common set.

## Options

| Option | Values | Default |
|---|---|---|
| `@name` | icon name from `utils/icon-set` (fa- prefix stripped); unknown names draw a fallback box and carry `data-icon-unknown` | — |
| `@size` | lg \| 2x \| 3x \| 4x \| 5x (scales the 16px icon) | — |
| `@spin` | boolean | `false` |
| `@fixedWidth` | boolean | `false` |
| `@label` | text; without it the icon is aria-hidden | — |

## Rules

- Icon-only buttons always carry an aria-label; the icon itself stays decorative.
- The icon takes the text colour; colour it with `color`, never `fill` or `stroke`.
- A new icon is drawn in `app/utils/icon-set.js` in the same style (24-unit grid, round caps and joins, outline first, `fill` only for solid variants) and its name is added to the list in `tests/integration/components/app-ui/icon-test.js`, which checks that every name `app/` uses is in the set.
