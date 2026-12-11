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
| `@statusOrder` | status names in the project's order: the order of the day popover's groups | order first met |
| `@search` | the calendar's active search, in Gaia's query syntax: ANDed into the day popover's "Open all N in Issues" link | — |
| `@onSelectEvent` | action(event): a bar or a popover row | — |
| `@onSelectDay` | action(date): a day without events | — |
| `@onMoveEvent` | action(event, days): an issue bar dragged to another day; without it nothing drags | — |

Drag (desktop, mouse or pen; aprom-5212): a bar of an issue that is not read-only or saving starts dragging after a
few pixels, so a click still opens it. A ghost follows the pointer, the day cell under it is highlighted and Esc
cancels; the drop gives the days between the day pressed and the day dropped on. Milestones never drag. The pointer
logic is shared with the time grid in `app/utils/calendar/event-drag.js`.

## Built from

- `AppUi::Calendar::DayPopover` (below) inside the `AppUi::Dropdown` of "+N more" (anchored popover); its trigger is restyled as link-coloured text under the
  component root, as the data table's row menu does.
- `{{tooltip}}` on bars and popover rows; `AppUi::StatusLabel`, `AppUi::Avatar` (`xs`) and `AppUi::Icon` in the
  popover rows; `AppUi::Avatar` on bars of two days or more.
- New markup: the grid, its day cells and the bars only (`app/styles/components/app-ui/calendar/month.scss`).

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject or milestone name | One line, cut off with "…"; the tooltip has the full text. |
| More than three events on a day | Two lanes show and the third holds "+N more"; the popover has every event of the day, split and filtered (see Day popover). The cell never grows. |
| An event placed in a lane past the third | Its day shows "+N more" even with three events or fewer, so the bar keeps its lane across the row. |
| Bar crosses a week | It ends flat at the row's edge and continues, flat on that side, on the next row. |
| Event without dates | Not shown (`calendarEvents` leaves it out). |

## Rules

- Bars and the popover use the status tokens only and always carry text; the status is also in the tooltip.
- The grid is one tab stop (`role="grid"`, `aria-label` the month); arrow keys move between days, Enter opens a day's
  popover or selects an empty day. Bars repeat the popover and are hidden from assistive technology.
- Esc closes the popover and returns the focus to its trigger.

## Day popover (`AppUi::Calendar::DayPopover`, aprom-5253)

The content of "+N more", documented here and not as a library entry of its own
(`app/components/app-ui/calendar/day-popover.{hbs,js}`; the split, filter and grouping are in
`app/utils/calendar/day-groups.js`).

- **Header:** the day ("Thu 17 December"), its total ("102 issues", milestones included) and a close button.
- **Filter:** `FormFields::FieldSearch`; narrows the shown segment by number or subject as you type (client-side).
- **Segments:** the segmented button group of the gantt scale, with counts: **Due today** (end date = the day;
  milestones due that day are here), **Starts today** (start = the day, not due that day) and **Ongoing** (the rest).
  They partition the day, so the counts add up to the total; they ignore the filter. It opens on Due today, or on the
  first non-empty segment when that is empty.
- **List:** grouped by status ("In Progress · 6") in `@statusOrder`, milestones first under "Milestones". A row is
  `AppUi::StatusLabel`, an `AppUi::Button @variant="link"` with "#N subject" (one line, "...", full text in the
  tooltip) and `AppUi::Avatar` (xs). Choosing a row closes the popover and calls `@onSelectEvent`, as a bar does. A
  segment or filter without results shows `AppUi::EmptyState`.
- **Layout:** header, filter, segments and footer stay; only the list scrolls. The footer reads "Showing N of M" when
  the filter narrows the segment, and holds the link "Open all N in Issues →" (aprom-5254): a `LinkTo` to
  `app.project.issue.index` whose `query` (`dayIssuesQuery` in `utils/calendar/queries.js`) is the issues covering the
  day plus the due-only ones, ANDed with `@search`. N counts the day's issues (milestones are not in the list); a day of milestones only has no link. The list's ezSearch shows it as chips and
  Clear removes it.
- **Keyboard:** the dropdown's own: Esc closes and returns the focus to "+N more"; Up and Down move the focus through
  the buttons and rows. Enter on a day opens the popover with the focus on its first row.
