# Gantt bar

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

A milestone or issue on the timeline. Bars too short for their label put it to the right.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::GanttChart::GanttBar` | `app/components/app-ui/gantt-chart/gantt-bar.hbs` ✓ | — |

![Gantt bar](img/gantt-bar.png)

The image shows, top to bottom: Kinds.

## Options

| Option | Values | Default |
|---|---|---|
| `kind` | milestone \| in progress \| done \| late \| new | — |
| `progress` | 0–100 | `0` |
| `draggable / resizable` | boolean | `true` |

## When it goes wrong

| Case | Rule |
|---|---|
| Bar shorter than its label | The label moves outside the bar and cuts off at the row end with a tooltip. |
