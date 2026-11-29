# Dropdown

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Actions · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

A button that opens a menu of actions. Measures on open and flips up or to the end when there is no room.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Dropdown` | `app/components/app-ui/dropdown.hbs` ✓ | [`public/ui-docs/dropdown.md`](../../../../public/ui-docs/dropdown.md) |

![Dropdown](img/dropdown.png)

The image shows, top to bottom: Closed and open; With headings.

## Options

| Option | Values | Default |
|---|---|---|
| `@align` | auto \| start \| end | `auto` |
| `@isPrimary` | boolean | `false` |
| `@title` | aria-label for the trigger | — |

## Blocks

<:button> <:content>

## When it goes wrong

| Case | Rule |
|---|---|
| Long item labels | Menus are 200–320px wide; longer labels cut off with “…” and a tooltip. |
| Many items | Over 320px tall the menu scrolls inside itself; it never grows past the screen. |

## Rules

- Esc closes and returns focus to the trigger; clicking outside closes.
- Opening a dropdown closes any other open overlay.
