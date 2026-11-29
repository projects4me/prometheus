# Type, spacing, radius

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Foundations · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle + new options

Inter by default; the font switch in each artboard’s Tweaks compares Source Sans 3 (today’s family).

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `tokens` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

> Canvas short names (`--s-1`, `--r`, `--r2`, `--pill`); the code names are `--p4m-space-1…6` and `--p4m-radius-card|control|pill` ([design system §4](../design-system.md#4-tokens)). The font and corners choices are decisions D1 and D2.

![Type, spacing, radius](img/type-spacing-radius.png)

The image shows, top to bottom: Type scale; Spacing scale; Radius (square corners set all three to 0).

## Options

| Option | Values | Default |
|---|---|---|
| `font` | inter \| source | `inter` |
| `--s-1 … --s-6` **NEW** | 4 · 8 · 12 · 16 · 20 · 24 | — |
| `--r` | card radius | `8px` |
| `--r2` | control radius | `6px` |
| `--pill` | pills and toggles | `999px` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.
