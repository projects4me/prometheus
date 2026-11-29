# Layers and breakpoints

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Foundations · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle + new options

One z-index scale, so things float in a predictable order. Four widths; the design changes layout at 600, 860 and 1180px.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `tokens` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

> The z-index scale maps onto the existing `--p4m-z-*` tokens in `app/styles/settings/tokens.scss` (design system §4.7); breakpoints become Sass variables `$p4m-bp-phone|tablet|laptop` (§4.8).

![Layers and breakpoints](img/layers-and-breakpoints.png)

The image shows, top to bottom: z-index scale (later layers sit on top); Breakpoints.

## Options

| Option | Values | Default |
|---|---|---|
| `--z-sticky` **NEW** | 10 | — |
| `--z-dropdown` **NEW** | 20 | — |
| `--z-drawer` **NEW** | 30 | — |
| `--z-modal` **NEW** | 50 | — |
| `--z-toast` **NEW** | 60 | — |
| `--z-tooltip` **NEW** | 70 | — |
| `--tap` **NEW** | 34px desktop · 44px phone | — |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.
