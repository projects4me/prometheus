# Colour

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Foundations · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle + new options

Semantic tokens first. Dark mode swaps every value; components never name a colour directly. Switch the theme in the top bar to compare.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `app/styles/settings/tokens.scss` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

> Token names on this card are the canvas short names (`--accent`, `--s-*`). The names to use in code, with light and dark values, are in the [design system §4](../design-system.md#4-tokens). "Switch the theme" refers to the canvas.

![Colour](img/colour.png)

The image shows, top to bottom: Core and feedback colours; Issue status (always a word, never colour alone).

## Options

| Option | Values | Default |
|---|---|---|
| `--accent` | crimson; actions, focus, selection | `#B3244F` |
| `--plum` | agents, milestones | `#6D28D9` |
| `--link` | links | `#1B6FA8` |
| `--s-*` | new · pend · prog · fb · rev · done · def | `status pairs` |
| `--s-danger / warn / ok / info` **NEW** | feedback pairs, each with -bg | — |
| `theme` | light \| dark | `light` |
| `corners` | rounded \| square (sets --r, --r2, --pill) | `rounded` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.
