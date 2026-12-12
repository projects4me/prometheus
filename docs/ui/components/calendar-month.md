# Calendar month grid

> **Phase 4 spec, in force.** See the [component index](README.md), the [design system](../design-system.md) and the
> [Calendar screen](../screens/issues/calendar.md).

**Group:** Display · **Today:** New component · **Phase 4 change:** New component

The month view of the calendar: seven columns, Monday first, six week rows. Issues are bars from start to end that
continue on the next week row; milestones show on their due day; three lanes per day, then "+N more".

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Calendar::Month` | `app/components/app-ui/calendar/month.js`; lanes and overflow in `app/utils/calendar/month-layout.js` | [`public/ui-docs/app-ui-calendar-month.md`](../../../public/ui-docs/app-ui-calendar-month.md) |

> Built in aprom-5206 (Component Library: Display → Calendar::Month). Visual target:
> [`img/calendar-desktop.png`](../screens/issues/img/calendar-desktop.png). Drag came with aprom-5212; the + on a day comes
> with its own issue.

## Options

| Option | Values | Default |
|---|---|---|
| `@date` | any day of the month, `YYYY-MM-DD` | today |
| `@today` | `YYYY-MM-DD` | the viewer's today |
| `@events` | events of `utils/calendar/events.js` | `[]` |
| `@selectedDay` | `YYYY-MM-DD`: the day whose panel is open; its cell is outlined (primary colour) | — |
| `@onSelectEvent` | action(event): a bar | — |
| `@onOpenDay` | action(date): "+N more", or Enter / Space on a day with events; the page opens the day panel | — |
| `@onSelectDay` | action(date): a day without events | — |
| `@onMoveEvent` | action(event, days): an issue bar dragged to another day; without it nothing drags | — |

Drag (desktop, mouse or pen; aprom-5212): a bar of an issue that is not read-only or saving starts dragging after a
few pixels, so a click still opens it. A ghost follows the pointer, the day cell under it is highlighted and Esc
cancels; the drop gives the days between the day pressed and the day dropped on. Milestones never drag. The pointer
logic is shared with the time grid in `app/utils/calendar/event-drag.js`.

## Built from

- `AppUi::Button @variant="link"` for "+N more"; it calls `@onOpenDay`, and the page shows the day in [`AppUi::Calendar::DayPanel`](calendar-day-panel.md)
  (the day's issues, filter, segments) or, after a row is chosen, `Issue::QuickView` with Back to the day.
- `{{tooltip}}` on bars; `AppUi::Avatar` on bars of two days or more.
- New markup: the grid, its day cells and the bars only (`app/styles/components/app-ui/calendar/month.scss`).

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject or milestone name | One line, cut off with "…"; the tooltip has the full text. |
| More than three events on a day | Two lanes show and the third holds "+N more"; "+N more" opens the day panel with every event of the day. The cell never grows. |
| An event placed in a lane past the third | Its day shows "+N more" even with three events or fewer, so the bar keeps its lane across the row. |
| Bar crosses a week | It ends flat at the row's edge and continues, flat on that side, on the next row. |
| Event without dates | Not shown (`calendarEvents` leaves it out). |

## Rules

- Bars use the status tokens only and always carry text; the status is also in the tooltip.
- The grid is one tab stop (`role="grid"`, `aria-label` the month); arrow keys move between days, Enter or Space opens a day's
  panel or selects an empty day. Bars repeat the day panel and are hidden from assistive technology.
- The panel is the page's (aprom-5574): `day` and `issue` are URL params of the calendar, so a reload or a shared link reopens
  the panel or the issue. Week and Day views still use `DayPopover` until aprom-5575.

## Day popover (`AppUi::Calendar::DayPopover`, aprom-5253)

Still used by the Week and Day views (aprom-5575 replaces it); the Month view opens the [day panel](calendar-day-panel.md)
instead, which has the same split, filter and grouping (`app/components/app-ui/calendar/day-popover.{hbs,js}`, `app/utils/calendar/day-groups.js`).
