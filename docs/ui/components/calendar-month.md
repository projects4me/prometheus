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
| `@onSelectEvent` | action(event): a bar or a popover row | — |
| `@onSelectDay` | action(date): a day without events | — |
| `@onMoveEvent` | action(event, days): an issue bar dragged to another day; without it nothing drags | — |

Drag (desktop, mouse or pen; aprom-5212): a bar of an issue that is not read-only or saving starts dragging after a
few pixels, so a click still opens it. A ghost follows the pointer, the day cell under it is highlighted and Esc
cancels; the drop gives the days between the day pressed and the day dropped on. Milestones never drag. The pointer
logic is shared with the time grid in `app/utils/calendar/event-drag.js`.

## Built from

- `AppUi::Dropdown` for "+N more" (anchored popover); its trigger is restyled as link-coloured text under the
  component root, as the data table's row menu does.
- `{{tooltip}}` on bars and popover rows; `AppUi::StatusLabel`, `AppUi::Avatar` (`xs`) and `AppUi::Icon` in the
  popover rows; `AppUi::Avatar` on bars of two days or more.
- New markup: the grid, its day cells and the bars only (`app/styles/components/app-ui/calendar/month.scss`).

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject or milestone name | One line, cut off with "…"; the tooltip has the full text. |
| More than three events on a day | Two lanes show and the third holds "+N more"; the popover lists every event of the day. The cell never grows. |
| An event placed in a lane past the third | Its day shows "+N more" even with three events or fewer, so the bar keeps its lane across the row. |
| Bar crosses a week | It ends flat at the row's edge and continues, flat on that side, on the next row. |
| Event without dates | Not shown (`calendarEvents` leaves it out). |

## Rules

- Bars and the popover use the status tokens only and always carry text; the status is also in the tooltip.
- The grid is one tab stop (`role="grid"`, `aria-label` the month); arrow keys move between days, Enter opens a day's
  popover or selects an empty day. Bars repeat the popover and are hidden from assistive technology.
- Esc closes the popover and returns the focus to its trigger.
