## Overview

`AppUi::Calendar::Month` draws the month view of the calendar (`docs/ui/screens/issues/calendar.md`): seven equal columns, Monday first, a header row and six week rows. Days outside the month are faint and today's number sits in the accent circle.

- **Bars**: an issue is a bar from its start to its end day, "#N subject" in its status tint. A bar that crosses a week ends flat at the row's edge and continues on the next row. A milestone shows on its due day as "<name> due" in the feedback tint. Text cuts off with "…"; the tooltip has the full text, the status, the assignee, the milestone and the dates (the status is never colour alone). Bars that span two days or more show the assignee's avatar.
- **Lanes**: each week row gives every event a lane, the lowest free on all its days, so a bar keeps its lane across the row (`utils/calendar/month-layout.js`). A day shows three lanes; when it has more events, the third lane holds **"+N more"**, an `AppUi::Dropdown` listing every event of the day with its status and assignee. Esc closes it and returns the focus.
- **Keyboard**: the grid is one tab stop. Arrow keys move between days (also into the days of the months around), Home and End go to Monday and Sunday of the row. Enter or Space on a day with events opens its popover with the focus on the first row; on a day without events it selects the day.

Data in, events out: the component never loads anything. The page maps its issues and milestones with `calendarEvents` (`utils/calendar/events.js`) and handles the selections.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @date | String | today | Any day of the month to show, `YYYY-MM-DD` |
| @today | String | the viewer's today | Today, for the accent circle and the first tab stop |
| @events | Array | `[]` | The events of `utils/calendar/events.js`, in date order |

## Events

| Callback | Payload |
|---|---|
| @onSelectEvent | the event of the bar clicked or the popover row chosen |
| @onSelectDay | the `YYYY-MM-DD` of a day without events that was clicked or activated with Enter |
| @onMoveEvent | `(event, days)`: an issue bar was dragged to another day; the days between the day pressed and the day dropped on. Without it nothing drags. Esc cancels a drag. |

## Do and Avoid

- Give it the calendar's events as they are; it sorts nothing and leaves out events without dates.
- Put it in a box with no padding: it draws its own borders between days.
- Avoid using it below 860px: the calendar shows the agenda list there.
- Drag, the + on a day and the page wiring are not part of this component.
