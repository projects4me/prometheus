# Issue tooltip

> Extracted from the Gantt's bar tooltip (aprom-5542), no visual change. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Overlays · **Today:** Lived in `AppUi::GanttChart::BarTooltip` · **Phase 4 change:** None (extracted as-is)

The card that shows when you hover or focus an issue on the Gantt: #number link, status, priority, type and subject; assignee, dates, milestone and time; the issue's links; who modified it and when. The Calendar uses the same card.

## Components

| Component | Where it is |
|---|---|
| `Issue::Tooltip` | `app/components/issue/tooltip.hbs` ✓ |
| tooltip theme `issue-tooltip` | `{{initialize-tooltip contentElement=… interactive=true theme="issue-tooltip"}}`; styles in `styles/components/issue/tooltip.scss` |

## Options

| Option | Values | Default |
|---|---|---|
| `@issue` | the issue | required |
| `@timeTotals` | a Map of issue id to `{ spent, estimated }` minutes; without it the Time row is left out | none |
| `@links` | an `IssueLinkLookup`; without it the Links section is left out | none |
| `@schedule` | the chart's schedule, for the conflict line | none |
| `@issues` | all issues, to resolve parent and children | none |

## Rules

- Built from `AppUi::StatusLabel`, `AppUi::PriorityIcon`, `AppUi::Avatar`, `AppUi::Icon` and `LinkTo` only.
- The caller owns one tooltip element and points it at the hovered issue (the Gantt registers a single shared element).
- Links show at most three rows per group, then "and N more".
