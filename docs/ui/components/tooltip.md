# Tooltip

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Overlays · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Names icon-only buttons and shows the full text of anything cut off. Never holds information that exists nowhere else.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `{{tooltip}} modifier (tippy, theme p4m)` | `app/modifiers/tooltip.js` ✓ | — |

> The `{{tooltip}}` modifier is `app/modifiers/tooltip.js`; rich tooltips use `app/modifiers/initialize-tooltip.js`.

![Tooltip](img/tooltip.png)

The image shows, top to bottom: Placement top.

## Options

| Option | Values | Default |
|---|---|---|
| `text` | string | — |
| `placement` | top \| bottom \| left \| right | `top` |

## Look

The theme is the inverse of the page, from tokens only: `--p4m-color-text` background and `--p4m-color-surface` text, so it is dark in the light theme and light in the dark theme, with no dark styles of its own. 12px text, 3px 8px padding, 200px wide at most, a 5px arrow, square corners, `--p4m-z-tooltip`. The styles are in `styles/components/tooltip.scss`: the tippy theme `p4m` (the `{{tooltip}}` modifier) and the `.p4m-tooltip` classes of the delegated tooltips (`data-toggle="tooltip"`, `utils/ui/delegated-tooltips.js`) share one look. Tippy's own attribute selectors stay. The component adds no strings (`components.tooltip` is empty).
