## Overview

`AppUi::Calendar::Agenda` draws the phone view of the calendar (`docs/ui/screens/issues/calendar.md`): a list of the month's events at 860px or less.

- **Rows**: one per event in date order. The day ("Mon 02", muted, tabular figures) comes first, then "#N subject" (wraps anywhere) with the status, the assignee and the dates below it. A milestone reads "<name> due".
- **Multi-day issues** are listed once, on their first day inside the month; events outside the month are left out.
- **Tap**: the whole row, at least 44px tall. A read-only issue links to its page; any other row calls `@onSelectEvent(event)`.
- **Empty**: "Nothing scheduled this month." in an `AppUi::EmptyState`.

Data in, events out: the component never loads anything. The page maps its issues and milestones with `calendarEvents` (`utils/calendar/events.js`).

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @date | String | today | Any day of the month to show, `YYYY-MM-DD` |
| @events | Array | `[]` | The events of `utils/calendar/events.js`, in date order |

## Events

| Callback | Payload |
|---|---|
| @onSelectEvent | the event of the row tapped (rows that are not links) |

## Do and Avoid

- Put it in a box with no padding; it draws its own row borders.
- Avoid using it above 860px: the calendar shows the month grid there.
- Page wiring (switching between grid and agenda) is not part of this component.
