# Icon

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Foundations · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle

The only way to draw an icon. Decorative icons are hidden from screen readers; an icon that carries meaning on its own gets a label.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Icon` | `app/components/app-ui/icon.hbs` ✓ | [`public/ui-docs/app-ui-icon.md`](../../../../public/ui-docs/app-ui-icon.md) |

> Phase 4 decides Font Awesome 4 or an own SVG set (see the design system, Decisions). `AppUi::Icon` is already the only place that writes icon markup, so the swap happens in one component.

![Icon](img/icon.png)

The image shows, top to bottom: Sizes; Spinning (loading); Common set.

## Options

| Option | Values | Default |
|---|---|---|
| `@name` | icon name (fa- prefix stripped) | — |
| `@size` | lg \| 2x \| 3x \| 4x \| 5x | — |
| `@spin` | boolean | `false` |
| `@fixedWidth` | boolean | `false` |
| `@label` | text; without it the icon is aria-hidden | — |

## Rules

- Icon-only buttons always carry an aria-label; the icon itself stays decorative.
- Phase 4 decides Font Awesome 4 vs our own SVG set; this component makes the swap one change.
