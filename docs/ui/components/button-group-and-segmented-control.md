# Button group and segmented control

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Actions · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

A set of related actions, or a choice between views (List / Timeline, All / Unread).

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `.btn-group` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `.seg` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

![Button group and segmented control](img/button-group-and-segmented-control.png)

The image shows, top to bottom: Segmented (choose one view); Button group.

## Options

| Option | Values | Default |
|---|---|---|
| `items` | [label, icon?] | — |
| `on` | selected item | `first` |
| `size` | sm \| md | `sm` |

## When it goes wrong

| Case | Rule |
|---|---|
| Too many options for the width | The control wraps onto two lines; past five options use a Select instead. |
