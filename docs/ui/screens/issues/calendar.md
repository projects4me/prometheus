# Calendar

> **Phase 4 spec, in force.** Canvas artboard `Calendar`. Design rules: [design system](../../design-system.md).
>
> **Text supersedes the images** (product decision, idea "Calendar") for: the **Day view**, **issue spans** (bars from
> start to end date), the **workspace side list** and the **search band** (`SavedSearch::CompactBar` replaces the
> Filter icon; see `img/gantt-desktop.png`). Everything else in the images stays the visual target:
> `img/calendar-desktop.png` (grid, chips, toolbar band), `img/calendar-phone.png` (agenda) and
> `img/issue-edit-phone.png` (form fields). The Gaia attachments `cal-month`, `cal-week` and `cal-phone-edit` are
> guides for layout and content only: the renderer can't draw Phase 4 components, so their buttons, colours and
> corners are stand-ins.

| | |
|---|---|
| Route | `app.project.calendar` (`/app/project/:shortcode/calendar`), from `app/router.js` |
| Today | `app/templates/app/project/calendar.hbs`: an empty `box-primary` (the "THE CALENDAR" slot renders nothing); route `app/routes/app/project/calendar.js` builds an `events` list on the controller that no template uses; loading template `calendar-loading.hbs` (`AppUi::Skeleton::Calendar`) |
| Page pattern | Day / Week / Month calendar inside the shell (its own pattern; closest is list) |
| Change | new screen (the route exists, the screen is empty today) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/calendar-desktop.png) | ![Phone](img/calendar-phone.png) |

## Purpose
See what is planned and due when: issues as bars from start to end date, planned hours on a day or week, and
milestone due dates, on a Day, Week or Month calendar. Open, edit, move and add issues from it, and lay the other
projects of the workspace next to this one.

## Regions
1. **Page head** ([PageHead](../../components/page-head.md)). Title "Calendar"; page action **New issue**
   (`AppUi::Button @variant="primary"`), which opens the shared add-issue dialog with no dates set.
2. **Empty-range note** (only when the visible range has nothing): an info
   [Callout](../../components/callout-and-alert.md) "Nothing is scheduled in this range. Issues and milestones with
   dates show up here."
3. **Calendar box** ([Box](../../components/box.md), no padding), two columns from 1180px: the side list (region 4)
   and the calendar.
   1. **Search band** (above the toolbar row, as on the Gantt page): `SavedSearch::CompactBar` filtering this
      project's issues. **Supersedes** the Filter icon of the image.
   2. **Toolbar row:** Previous (‹ icon-only ghost `AppUi::Button`), the range title ("November 2026" in Month,
      "9 – 15 Nov 2026" in Week, "Wed 11 Nov 2026" in Day; 15px bold), Next (›), Today (`AppUi::Button` default
      `sm`). Right side: the Day / Week / Month segmented group (as `components/app-ui/gantt-chart.hbs` ~l.38:
      `app-ui-button-group--segmented`, `AppUi::Button @variant="default" @size="sm"`, `is-selected` and
      `aria-pressed`). Below 1180px a "Calendars" button (`AppUi::Button` default `sm`) joins this row.
   3. **Month grid** (`role="grid"`, `aria-label` = the month): seven equal columns, Monday first, a header row
      Mon … Sun (12px, muted, centred), six week rows, each day cell at least 118px high. The day number sits top
      left (12px, tabular figures); days outside the month are faint; today's number is in an accent circle.
      **Built (aprom-5252):** each day's total (issues + milestones; an issue counts on every day it spans) sits top
      right of the number row (muted caption, tabular figures), clear of the + and in the day's aria-label; the toolbar
      shows "612 issues · 4 milestones" after Today in every view.
      - **Issues are bars** from start date to end date. A bar that crosses a week boundary ends at the row edge
        and **continues on the next week row** (flat edge on the continuing side). An issue with only an end date
        shows on that day (a one-day bar). An issue with neither date doesn't show.
      - **Three lanes** per day. A bar keeps its lane across the days it spans. When a day has more than three
        events, the cell shows "+N more" (link-coloured text button) that opens a popover listing the day.
      - **Milestones** show on their due date as a one-line chip "<milestone> due" (feedback/plum tint).
      - **+ per day:** at the cell's top right, shown on hover and focus (always on touch): `AppUi::DottedAddButton`
        or an icon-only `AppUi::Button` (ghost `sm`, `AppUi::Icon` plus, `aria-label` "Add issue on <date>").
   4. **Week and Day grid:** a time grid from 09:00 to 18:00 (hour rows, hour labels in a left gutter, 12px muted).
      Week has seven day columns, Day has one wide column. Issues sit as blocks at their **planned hours** from
      `utils/gantt/schedule.js` (the schedule the Gantt shows); an issue over several days has one block per day, on
      the hours planned for that day. An **all-day row** above the grid holds milestone due dates and the issues the
      schedule can't place. Today's column is tinted (accent via `color-mix`). The + of Month sits in each day's
      all-day cell. Each day header shows the day's total after the date, as Month does.
      **Overflow (aprom-5545):** an overlapping group takes at most three columns in Week (two blocks, then a "+N"
      chip over the group's hours) and in Day as many as keep a block at least `--p4m-space-100` wide. The blocks
      shown are the longest first, then by number. The all-day row shows one chip, then "+N more". "+N" and "+N more"
      open the day popover of Month.
   5. **Event content:** "#N subject" (one line, "…" when long), status (`AppUi::StatusLabel`), assignee
      (`AppUi::Avatar`, small) and milestone. On a month bar the status and avatar show when the bar is wide enough;
      **the full content (subject, status, assignee, milestone, dates) is in the tooltip** (`{{tooltip}}`). Week and
      Day blocks show subject, status and assignee when tall enough.
   6. **Event colours** use the status tokens only and always carry text: in-progress tint, done tint, milestone =
      feedback/plum tint.
   7. **Agenda list** (≤860px only, replaces the grid in every view): one row per event in date order: the date
      ("Mon 02", 64px, muted, tabular) and the event title as a link-styled button that wraps, with status and
      assignee under it. A multi-day issue appears once, on its start day, with its date range. In Day view the
      agenda lists that day's events in hour order. Each day header carries a "+" button.
4. **Side list: workspace calendars** (a column left of the calendar from 1180px; below that it opens from the
   "Calendars" button in a [bottom sheet or modal](../../components/large-modal-and-bottom-sheet.md)):
   - **This project** first, always on, with its code; not toggleable.
   - **The other projects of the workspace** as `FormFields::FieldCheckbox` rows (name and project code), only those
     the user may read. A project outside a workspace shows just itself.
   - **Nothing loads until a project is ticked.** Ticked codes are in the URL as `?also=CODE1,CODE2`.
   - Events of other projects are **faint** (lower-opacity tint, no assignee), **read-only** (no edit sheet, no
     drag, no +) and **open their issue page** on click; their tooltip names the project.

### Components
Exactly what each region uses:

| Region | Component |
|---|---|
| Page head | `AppUi::PageHead`; New issue = `AppUi::Button @variant="primary"` |
| Calendar box | `AppUi::Box` |
| Previous / Next | `AppUi::Button`, icon-only, ghost, with `AppUi::Icon` |
| Today, Calendars | `AppUi::Button`, default `sm` |
| Day / Week / Month | segmented button group, as `components/app-ui/gantt-chart.hbs` ~l.38 |
| Search band | `SavedSearch::CompactBar` |
| Side list rows | `FormFields::FieldCheckbox` |
| Status, assignee, icons | `AppUi::StatusLabel`, `AppUi::Avatar`, `AppUi::Icon` |
| "+N more" popover | `AppUi::Dropdown` |
| + on a day | `AppUi::DottedAddButton` or an icon-only `AppUi::Button` |
| Edit sheet | `Issue::EditSheet` (built on `AppUi::Modal`; see New) |
| Calendars sheet | `AppUi::Modal` |
| Notes and errors | `AppUi::Callout`, `AppUi::EmptyState` |
| Loading | `AppUi::Skeleton::Calendar` |
| Long text | the `{{tooltip}}` modifier |
| Edit sheet fields | `FormFields::*` only |

Status colours come from the status tokens only. The month grid, the week/day time grid, the agenda list and the
event bar have no component today (see New).

## Data
- Issues of this project for the **visible range** only (Month: first to last visible day; Week: its seven days;
  Day: that day): `store.query('issue', { fields: 'Issue.id,Issue.subject,Issue.issueNumber,Issue.status,
  Issue.startDate,Issue.endDate,Issue.estimate,Issue.priority,Issue.milestoneId', query: '((Issue.projectId : X) AND
  (Issue.endDate >= <first day>) AND (Issue.startDate <= <last day>))', rels: 'assignedTo', sort: 'Issue.startDate',
  order: 'ASC', limit: -1 })`, so spans that start before the range come back. Issues with only an end date must also
  come back (one-day bar): the full condition is `(Issue.endDate in range) OR (Issue.startDate <= <last day> AND
  Issue.endDate >= <first day>)`. The build issue writes it in the form `services/query-schema.js` accepts and verifies
  it against Gaia.
  Re-queried when the range, view or search changes. Use the tracked project's id (`services/tracked-project.js`),
  not `params.project_id` (the `app.project` param is `shortcode`).
- Planned hours: `utils/gantt/schedule.js` over the loaded issues. Issues it can't place go to the all-day row.
- Milestones: `store.query('milestone', { query: '(Milestone.projectId : X)', fields: …, limit: -1 })` for due dates
  in range.
- Other projects: the workspace's project list feeds the side list; each ticked project gets the same two queries
  with its own id. Nothing is requested until ticked; unticking drops them.
- Search band: the same query schema as the issue list, ANDed in (this project only).
- Writes go through the store: the edit sheet and drag save the issue (`startDate`, `endDate`, `status`,
  `assignedTo`, `milestone`); the optional comment is a `comment` record on the issue.
- Live updates: none to start. Optional later: `issue.dates.changed` from Hermes moves an event.

## Interactions
- **URL state** (`UrlState`): `?view=day|week|month&date=YYYY-MM-DD` (plus `also=` above). `date` is any day inside
  the visible range (default today; default view `month`). Back and refresh return to it.
- ‹ / › move by a month, a week or a day; Today jumps to today and focuses today's cell. Switching view keeps `date`.
- **Click (desktop) or tap (phone) an issue of this project:** opens `Issue::EditSheet`: start and end date with
  shift buttons (−1 / +1 day, and a shift-both pair), status, assignee, milestone, an optional comment (saved as a
  comment on the issue) and **Open issue** (goes to `app.project.issue.page`), with Save and Cancel. A modal on
  desktop, a bottom sheet on phones ([Large modal and bottom sheet](../../components/large-modal-and-bottom-sheet.md)).
- **Milestone chip:** opens the milestone on the task board (`app.project.board?milestone=<id>`).
- **Other-project events:** open that project's issue page; nothing else.
- **Drag** (desktop only, >860px): moving a bar or block to another day **shifts both dates and keeps the length**.
  In Week and Day, vertical movement changes nothing (hours come from the schedule). The drop saves at once; on
  failure the event snaps back and an error toast shows. **Milestones and other-project events can't be dragged.**
  The keyboard alternative is the edit sheet's shift buttons.
- **+ on a day:** opens the shared add-issue dialog with start and end date set to that day.
- "+N more" (and the Week/Day "+N"): opens a popover ([Dropdown](../../components/dropdown.md)) anchored to the cell or chip: the day and its total, a
  filter, the segments Due today / Starts today / Ongoing and the events grouped by status (see
  [Day popover](../../components/calendar-month.md)); Esc closes it and returns focus.
- **Calendars:** ticking or unticking loads or drops that project and updates `?also=`.
- Keyboard: arrow keys move between day cells; Enter on a cell with events opens its popover.

## States
- **Loaded:** as above.
- **Loading:** `AppUi::Skeleton::Calendar` (route `calendar-loading.hbs`) on first load; on a range, view or tick
  change the grid keeps its size and shows skeleton rows in place of events.
- **Empty range:** the grid shows with the info callout above it; on phones the agenda shows "Nothing scheduled in
  this range." (small [EmptyState](../../components/empty-error-and-loading.md)).
- **No calendars ticked:** the side list shows only this project; no request for other projects is made.
- **Error:** "Couldn't load the calendar" with Try again, in place of the grid. A failing other-project load shows
  a warning `AppUi::Callout` in the side list for that project only; the rest stays.
- **Saving (edit, drag):** the event shows a pending state; a failure restores it and shows an error toast.

## Phone and tablet
- **≤860px:** the grid is hidden and the agenda list shows instead (same data, same order); drag is off and a tap
  opens the edit sheet. The toolbar wraps: navigation and Today on the first row, Day/Week/Month and Calendars on the
  second; the search band is a row above.
- **<1180px:** the side list moves into the "Calendars" sheet.
- **≤600px:** agenda rows and the + button are at least 44px tall; the whole row is the tap target; the edit sheet is
  a bottom sheet (field look: `img/issue-edit-phone.png`).

## Edge cases
- **Long subject or milestone name:** chips cut off with "…" and show the full text in the tooltip; agenda rows and
  the edit sheet wrap anywhere.
- **Many events on one day:** three lanes then "+N more"; the cell never grows taller than its row's tallest cell.
  In Week and Day, an overlapping group past its column cap shows its longest blocks and a "+N" chip; the all-day
  row shows one chip then "+N more"; every hidden event is in the day popover.
- **Multi-day issues:** bars across days in Month (continuing on the next week row); one block per day in Week and Day.
- **End before start in the data:** drawn as a one-day bar on the end date; the edit sheet validates start ≤ end.
- **Days outside the month:** shown faint; their events are shown too (the query covers the visible range).
- **Time zones:** dates are calendar dates (`YYYY-MM-DD`); never shifted by the viewer's time zone.
- **No permission to edit:** the event opens the issue page instead of the edit sheet; no drag, no +.

## Change from today
- Today the page is an empty box; everything on this screen is new UI.
- Today's route builds FullCalendar-style events that nothing renders; that code goes and the route loads the
  visible range instead.
- Day view, spans, the side list and the search band go beyond the images (see the note at the top).
- Nothing visible is removed.

## New (needs its own issue)
- Calendar components: month grid with span bars and lanes, week/day time grid, agenda list, event bar: no component
  today; plan as a component issue first.
- Route: range queries, milestone due dates, URL state (`view`, `date`, `also`), fix of the `params.project_id` lookup.
- `Issue::EditSheet` for the calendar (built in aprom-5210, lifted from the Gantt's edit sheet; the calendar adopts it in
  aprom-5211) and the shared add-issue dialog with preset dates (no shared dialog component today).
- Drag to shift dates (desktop).
- Workspace side list (`?also=`), including a way to list the workspace's projects.
- Search band on the calendar (`SavedSearch::CompactBar`).
