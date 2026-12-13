## Overview

`AppUi::Calendar::TimeGrid` draws the Week and Day views of the calendar (`docs/ui/screens/issues/calendar.md`): a header row with the days (today's header has the brand-subtle background), an all-day row, then a time grid from 09:00 to 18:00 with the hours in a left gutter. `@days` 7 shows Monday to Sunday of `@date`; 1 shows `@date` alone. Weekend columns are muted and today's column has the brand-subtle background.

- **Blocks**: an issue is drawn at its planned working hours, the planning the Gantt shows on its Hours scale (`utils/gantt/schedule.js`): its window runs from its start day 09:00 to its end day 18:00; it lasts its estimate (or, unestimated, its share of the window) and starts no earlier than the issues blocking it end. Work planned over several days is one block per day, flat on the side where it goes on. A block shows "#N subject", then the status, the assignee's avatar and the milestone, as far as it is tall enough; the tooltip has the full text, the dates and the planned hours.
- **All-day row**: milestones on their due day ("<name> due", flag icon) and issues the plan has no hours for.
- **Overlaps**: blocks that overlap sit side by side and share the column width (`utils/calendar/time-layout.js`).
- **Overflow**: a group takes at most three columns in Week (two blocks, then a "+N" chip over the group's hours) and in Day as many as keep a block `--p4m-space-100` wide; the blocks shown are the longest, then by number. The all-day row shows one chip, then "+N more". Both are link buttons that call `@onOpenDay(date)`; the page opens the day panel (`AppUi::Calendar::DayPanel`) listing every event of the day, and `@selectedDay` outlines that column. Each day header shows the day's total.

Data in, events out: the component never loads anything. The page maps its issues and milestones with `calendarEvents` (`utils/calendar/events.js`), loads the blocks links with `blocksLinksQuery` and maps them with `blocksLinks` (`utils/calendar/queries.js`), and passes the estimates in hours.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @days | Number | `7` | `7` for the week of `@date`, `1` for the day |
| @date | String | today | The day, or any day of the week, `YYYY-MM-DD` |
| @today | String | the viewer's today | Today, for the brand-subtle header and column |
| @events | Array | `[]` | The events of `utils/calendar/events.js` |
| @blocksLinks | Array | `[]` | `{ sourceId, targetId }` issue record ids: the source blocks the target |
| @estimates | Map or Object | none | Issue record id → estimated hours |
| @selectedDay | String | none | The day whose panel is open; its column is outlined |

## Events

| Callback | Payload |
|---|---|
| @onOpenDay | `(date)`: a "+N" chip or "+N more" was chosen |
| @onSelectEvent | the event of the block or all-day chip chosen |
| @onMoveEvent | `(event, days)`: an issue block or chip was dragged to another day column (the hours are ignored). Without it nothing drags. Esc cancels a drag. |

## Do and Avoid

- Pass the same links and estimates as the Gantt, so a block sits where the Gantt's Hours scale puts the bar.
- Put it in a box with no padding: it draws its own borders between days.
- Avoid using it below 860px: the calendar shows the agenda list there.
- Drag, the + per day and the page wiring are not part of this component.
