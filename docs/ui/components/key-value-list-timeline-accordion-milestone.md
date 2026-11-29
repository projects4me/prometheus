# Key–value list, timeline, accordion, milestone

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Record details, activity and grouped content.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `.kv` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `AppUi::Timeline` | `app/components/app-ui/timeline.hbs` ✓ | — |
| `AppUi::Accordion` | `app/components/app-ui/accordion.hbs` ✓ | — |
| `AppUi::MilestoneOverview` | `app/components/app-ui/milestone-overview.hbs` ✓ | — |

![Key–value list, timeline, accordion, milestone](img/key-value-list-timeline-accordion-milestone.png)

The image shows, top to bottom: Key–value; Timeline; Accordion; Milestone overview.

## Options

| Option | Values | Default |
|---|---|---|
| `Timeline @activities / @dataKey` | grouped by date | — |
| `Accordion @sections / @canOpenMultipleSections` | — | `false` |
| `MilestoneOverview @milestone @payload @compact` | — | `false` |

## When it goes wrong

| Case | Rule |
|---|---|
| Long values | Values wrap anywhere; the key column keeps its width (100px on phones). |
