# Stat tile, progress, chart

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Numbers at a glance on dashboards and overviews.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `.info-box` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `.progress` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `Charts::OpenClosedChart` | `app/components/charts/open-closed-chart.hbs` ✓ | — |

![Stat tile, progress, chart](img/stat-tile-progress-chart.png)

The image shows, top to bottom: Stat tiles; Progress; Open vs closed.

## Options

| Option | Values | Default |
|---|---|---|
| `InfoBox tone` | accent \| ok \| warn \| danger \| info | `accent` |
| `Progress variant` | default \| done \| danger \| info | `default` |
| `Donut @openCount / @closedCount` | numbers | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Huge number | Numbers wrap rather than overflow; labels cut off with a tooltip. |
| Nothing yet | An empty ring, never a broken chart. |
