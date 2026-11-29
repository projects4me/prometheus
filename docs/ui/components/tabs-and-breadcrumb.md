# Tabs and breadcrumb

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Tabs switch panes inside a box; the breadcrumb shows the path below the project.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Tabs` | `app/components/app-ui/tabs.hbs` ✓ | [`public/ui-docs/tabs.md`](../../../../public/ui-docs/tabs.md) |
| `.breadcrumb` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

![Tabs and breadcrumb](img/tabs-and-breadcrumb.png)

The image shows, top to bottom: Tabs with counts and tools; Breadcrumb.

## Options

| Option | Values | Default |
|---|---|---|
| `@active / @onChange` | tab name | `first` |
| `Tab @name / @count` | — | — |
| `Pane @name` | renders only while active | — |

## Blocks

<:tabs> <:panes> <:tools>

## When it goes wrong

| Case | Rule |
|---|---|
| More tabs than space | The tab row scrolls sideways inside itself, keeping the active tab in view. |
