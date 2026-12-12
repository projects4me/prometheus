## Overview

`Issue::Tooltip` is the issue card shown in a tooltip on hover or focus. The Gantt shows it on its bars and the Calendar will show it too.

- **Head**: the #number link, status, priority, type and subject.
- **Facts**: assignee, dates, milestone and, with `@timeTotals`, the time spent.
- **Links**: with `@links`, a conflict line and the issue's blocked by, blocks, split, relates, parent and children rows (three per group, then "and N more").
- **Footer**: who modified the issue and when.

Render it inside a tooltip with `theme="issue-tooltip"`.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @issue | Issue | required | The issue to show |
| @timeTotals | Map | none | Issue id to `{ spent, estimated }` minutes; without it the Time row is left out |
| @links | IssueLinkLookup | none | The issue links; without it the Links section is left out |
| @schedule | Object | none | The chart's schedule, for the conflict line |
| @issues | Array | none | All issues, to resolve parent and children |

## Do and Avoid

- Pass only the data the page has: leave out `@timeTotals` or `@links` rather than passing empty ones.
- Don't give it its own tooltip per row; share one element and change `@issue`.
