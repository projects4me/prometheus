# Tooltip

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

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
