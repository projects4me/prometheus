# Stat tile, progress, chart

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Numbers at a glance on dashboards and overviews.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::StatTile` (R1 check passed: 14 template uses) | `app/components/app-ui/stat-tile.hbs` ✓ | [`public/ui-docs/app-ui-stat-tile.md`](../../../public/ui-docs/app-ui-stat-tile.md) |
| `AppUi::StatTile::Progress` (new bar; legacy `.progress` stays until the Status issue moves it) | `app/components/app-ui/stat-tile/progress.hbs` ✓ | same page |
| `Charts::OpenClosedChart` | `app/components/charts/open-closed-chart.hbs` ✓ | — |

![Stat tile, progress, chart](img/stat-tile-progress-chart.png)

The image shows, top to bottom: Stat tiles; Progress; Open vs closed.

> **Landed in aprom-5130:** the stat tile is a component (the `.info-box` markup was used in 14 places). The project overview summary uses it. Still on `.info-box` markup: `conversation/vote-body.hbs`, `milestone-blocks/*`, `project/milestones.hbs` and `app/workspace/index.hbs`. Still on `.progress`: `project/milestones.hbs`, `app-ui/milestone-overview.hbs` and the task board. `info-box*` and `progress*` stay in `legacy/components/_labels.scss` for them. The chart colours come from `--p4m-color-success` and `--p4m-color-info`, read at draw time.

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
