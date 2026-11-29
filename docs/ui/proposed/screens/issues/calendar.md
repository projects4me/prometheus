# Calendar

> **Proposed (Phase 4), not yet in force.** Canvas artboard `Calendar`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.project.calendar` (`/app/project/:shortcode/calendar`), from `app/router.js` |
| Today | `app/templates/app/project/calendar.hbs`: an empty `box-primary` (the "THE CALENDAR" slot renders nothing); route `app/routes/app/project/calendar.js` builds an `events` list on the controller that no template uses; loading template `calendar-loading.hbs` (`AppUi::Skeleton::Calendar`) |
| Page pattern | plain month grid inside the shell (its own pattern; closest is list) |
| Change | new screen (the route exists, the screen is empty today) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/calendar-desktop.png) | ![Phone](img/calendar-phone.png) |

## Purpose
See what is due when: issues and milestone due dates on a month (or week) calendar, and open any of them.

## Regions
1. **Page head.** Title "Calendar". No page actions.
2. **Empty-month note** (only when the month has nothing): an info [Callout](../../components/callout-and-alert.md)
   "Nothing has a due date this month. Issues and milestones with dates show up here."
3. **Calendar box** ([Box](../../components/box.md), no padding):
   1. **Toolbar row:** Previous month (‹ icon button), the month title ("November 2026", 15px bold), Next month (›),
      Today ([Button](../../components/button.md) `sm`). Right side: Month / Week
      [Segmented control](../../components/button-group-and-segmented-control.md) and Filter (filter icon).
   2. **Month grid** (`role="grid"`, `aria-label` = the month): seven equal columns, Monday first. A header row with
      Mon … Sun (12px, muted, centred). Six week rows; each day cell is at least 118px high, with:
      - the day number at the top left (12px, tabular figures); days outside the month are faint; today's number sits
        in an accent circle with white text;
      - up to **two events**, each a one-line chip (12px, "…" when too long, full title in the tooltip) that links to
        the issue page;
      - "+N more" (link-coloured text button) when the day has more than two.
   3. **Event colours** use the status tokens and always carry text: an issue in progress uses the in-progress
      tint, a done issue the done tint, a milestone due date the feedback/plum tint and reads "<milestone> due".
      The chip text is "#N short subject".
   4. **Agenda list** (≤860px only, replaces the grid): one row per event in date order: the date ("Mon 02", 64px,
      muted, tabular) and the event title as a link that wraps.

Components: `AppUi::Box`, `AppUi::Button`, `.seg` segmented control, the `{{tooltip}}` modifier
([Tooltip](../../components/tooltip.md)), [Empty, error and loading](../../components/empty-error-and-loading.md).
The month grid and the agenda list have no component today (see New).

## Data
- Today's route already queries the issues: `store.query('issue', { fields: 'Issue.id,Issue.subject,Issue.issueNumber,
  Issue.status,Issue.startDate,Issue.endDate,Issue.priority', query: '(Issue.projectId : X)', rels: 'assignedTo',
  sort: 'Issue.startDate', order: 'ASC', limit: -1 })`. Change it to the visible range only:
  `((Issue.projectId : X) AND (Issue.endDate >= <first visible day>) AND (Issue.endDate <= <last visible day>))`,
  re-queried when the month or week changes. It reads `params.project_id` from `app.project`, but that route's param
  is `shortcode`: use the tracked project's id (`services/tracked-project.js`).
- An issue shows on its **due date** (end date). Issues with no end date don't show.
- Milestones: `store.query('milestone', { query: '(Milestone.projectId : X)', fields: …, limit: -1 })` for the end
  dates in range.
- Filter: the same query schema as the issue list (`services/query-schema.js`), ANDed in.
- Live updates: none today. Optional later: `issue.dates.changed` from Hermes moves an event.

## Interactions
- ‹ / › change the month (or week); Today jumps to the current month and focuses today's cell.
- The visible month (or week) and view are kept in the URL (`UrlState`, e.g. `?month=2026-11&view=month`), so Back
  and refresh return to it (see New).
- Click an event chip: opens the issue page (`app.project.issue.page`); a milestone opens the milestone on the task
  board (`app.project.board?milestone=<id>`).
- "+N more": opens a popover ([Dropdown](../../components/dropdown.md)) anchored to the cell with every event of
  that day; Esc closes it and returns focus.
- Month / Week: Week shows one row of seven taller day columns with every event listed (no "+N more").
- Filter: opens the filter builder ([Search and filters](../../components/search-and-filters.md)).
- Keyboard: arrow keys move between day cells in the grid; Enter on a cell with events opens its popover.

## States
- **Loaded:** as above.
- **Loading:** `AppUi::Skeleton::Calendar` (route `calendar-loading.hbs`) on first load; on month change the grid
  keeps its size and shows list skeleton rows in place of events.
- **Empty month:** the grid shows with no events and the info callout above it; on phones the agenda shows "Nothing
  scheduled this month." (small empty state).
- **Error:** "Couldn't load the calendar" with Try again, in place of the grid.

## Phone and tablet
- **≤860px:** the grid is hidden and the agenda list shows instead (same data, same order). The toolbar wraps:
  month navigation and Today on the first row, Month/Week and Filter on the second.
- **≤600px:** agenda rows are at least 44px tall; the whole row is the tap target.

## Edge cases
- **Long subject or milestone name:** chips cut off with "…" and show the full text in the tooltip; agenda rows
  wrap anywhere.
- **Many events on one day:** two chips then "+N more"; the cell never grows taller than its row's tallest cell.
- **Multi-day issues:** shown on the due date only (start dates are not drawn as spans).
- **Days outside the month:** shown faint; their events are shown too, because the query covers the visible range.
- **Time zones:** dates are calendar dates (`YYYY-MM-DD`); never shifted by the viewer's time zone.

## Change from today
- Today the page is an empty box; everything on this screen is new UI.
- Today's route builds FullCalendar-style events (`start`/`end` with times, `className` = status, `url`) that nothing
  renders; that code goes and the route loads the visible range instead.
- Nothing visible is removed.

## New (needs its own issue)
- The whole calendar: month grid, week view, agenda list, "+N more" popover, filter, URL state for the month: not in
  the app today (the route exists, the screen is empty).
- A calendar component (month grid + agenda): no component today; plan it as a component issue first.
- Milestone due dates on the calendar: not loaded by today's route.
- Fix of the route's `params.project_id` lookup (the `app.project` param is `shortcode`).
