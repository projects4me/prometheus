# Calendar week and day grid

> **Phase 4 spec, in force.** See the [component index](README.md), the [design system](../design-system.md) and the
> [Calendar screen](../screens/issues/calendar.md).

**Group:** Display · **Today:** New component · **Phase 4 change:** New component

The Week and Day views of the calendar: a time grid from 09:00 to 18:00 with an hour gutter, seven day columns
(Monday first) or one, and an all-day row on top. Issues are blocks at their planned working hours, the planning the
Gantt shows.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Calendar::TimeGrid` | `app/components/app-ui/calendar/time-grid.js`; planning, all-day row and overlaps in `app/utils/calendar/time-layout.js` | [`public/ui-docs/app-ui-calendar-time-grid.md`](../../../public/ui-docs/app-ui-calendar-time-grid.md) |

> Built in aprom-5208 (Component Library: Display → Calendar::TimeGrid). Visual target: the header row and borders of [`img/calendar-desktop.png`](../screens/issues/img/calendar-desktop.png); the Gaia attachment
> `cal-week` is a layout guide only. Drag came with aprom-5212; the + per day comes with its own issue.

## Options

| Option | Values | Default |
|---|---|---|
| `@days` | `7` (week, Monday to Sunday of `@date`) or `1` (day) | `7` |
| `@date` | the day, or any day of the week, `YYYY-MM-DD` | today |
| `@today` | `YYYY-MM-DD` | the viewer's today |
| `@events` | events of `utils/calendar/events.js` | `[]` |
| `@blocksLinks` | `{ sourceId, targetId }` issue record ids (`blocksLinks` of `utils/calendar/queries.js`) | `[]` |
| `@estimates` | `Map` or object, issue record id → estimated hours | none |
| `@selectedDay` | `YYYY-MM-DD` of the day whose panel is open; its column is outlined | — |
| `@onOpenDay` | required for the chips to work: action(date): a "+N" chip or "+N more" was chosen; the page opens the day panel | — |
| `@onSelectEvent` | action(event): a block or an all-day chip | — |
| `@onMoveEvent` | action(event, days): an issue block or chip dragged to another day column; without it nothing drags | — |

Drag (desktop, mouse or pen; aprom-5212): as in the month grid (`app/utils/calendar/event-drag.js`); the drop target is
the day column, its header or its all-day cell, and the height is ignored: the hours come from the plan.

## Planning

- `plannedSchedule` feeds the issue events to `utils/gantt/schedule.js`, the Gantt's planning: an issue's window is
  its start day 09:00 to its end day 18:00 (weekends skipped); it lasts its estimate or, unestimated, its share of the
  window; it starts no earlier than the issues blocking it end.
- `timeLayout` cuts each plan to each visible day's 09:00–18:00: work over several days is one block per day, flat on
  the side where it goes on. Milestones (on their due day) and issues the plan has no hours for go in the all-day row.
- `layoutOverlaps` sets overlapping blocks side by side: the leftmost free column, and one column count per
  overlapping group.
- `collapseOverlaps` caps a group's columns (aprom-5545): past `maxColumns` it keeps the first `maxColumns - 1`
  blocks (longest first, then by number) and adds a "+N" chip in the last column over the group's time range. The
  cap is `WEEK_COLUMNS` (3: two blocks and the chip) in Week; in Day, the column width over `--p4m-space-100`, never
  less than Week's. The all-day row keeps `ALL_DAY_CHIPS` (1) chip, then "+N more".
- The page loads the links with `blocksLinksQuery(projectId)` (type and project filtered on the server) and maps them
  with `blocksLinks(records)`; the estimates come from the issues' `est` time logs, as on the Gantt.

## Built from

- `AppUi::Button` (`link`) for the blocks and all-day chips, restyled as tinted cards under the component root, as the
  agenda restyles its rows; `{{tooltip}}` on both.
- `AppUi::StatusLabel` and `AppUi::Avatar` (`xs`) in the blocks; `AppUi::Icon` (flag) on milestone chips.
- `AppUi::Button` (`link`, `xs`) for "+N" and "+N more", styled as the month's "+N more"; it calls `@onOpenDay`, which opens
  the [day panel](calendar-day-panel.md).
- New markup: the grid, its header, all-day cells, hour slots and the block layout only
  (`app/styles/components/app-ui/calendar/time-grid.scss`).

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject or milestone name | One line, cut off with "…"; the tooltip has the full text. |
| Short block | Shows what fits (subject first, then status, assignee, milestone); the tooltip has everything, with the planned hours. |
| Many overlapping blocks | Up to the cap they share the column width; past it the longest show and a "+N" chip opens the day panel. |
| Many all-day events | One chip, then "+N more", which opens the day panel. |
| Blocker ends after the window | The blocked issue is pushed past its end date, as on the Gantt, and drawn where it is planned. |
| Event without dates | Not shown (`calendarEvents` leaves it out). |

## Rules

- Blocks and chips use the status tokens only and always carry text; the status is also in the tooltip.
- Weekend columns are muted; today's column and header carry the `--p4m-color-brand-subtle` background and the number is
  bold, with no circle. Today beats the weekend muting; a drop target keeps its brand outline.
- Every block and chip is a button: one tab stop each; Enter or Space selects it.
