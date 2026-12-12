# Calendar day panel

> **Phase 4 spec, in force.** See the [component index](README.md), the [design system](../design-system.md) and the
> [side panel](side-panel.md).

**Group:** Overlays · **Today:** Content of `AppUi::Calendar::DayPopover`, moved into the side panel · **Phase 4 change:** New component (aprom-5573)

A day's events in `AppUi::SidePanel`: what the month view's "+N more" opens instead of the dropdown. The calendar is
wired to it in aprom-5574; `DayPopover` goes with the later issues.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Calendar::DayPanel` | `app/components/app-ui/calendar/day-panel.js`; splitting, filtering and grouping in `app/utils/calendar/day-groups.js` | [`public/ui-docs/app-ui-calendar-day-panel.md`](../../../public/ui-docs/app-ui-calendar-day-panel.md) |

## Options

| Option | Values | Default |
|---|---|---|
| `@date`, `@title` | the day (`YYYY-MM-DD`) and its heading ("Thu 17 December") | none |
| `@events` | the day's events (`utils/calendar/events.js`) | none |
| `@statusOrder` | the project's status names in display order | order first met |
| `@search` | the calendar's search, ANDed into "Open all N in Issues" | none |
| `@segment`, `@filter` | the page keeps the segment (`due`, `starts`, `ongoing`) and filter text | the panel keeps its own |
| `@loading`, `@error`, `@onRetry` | the skeleton and error list states | off |
| `@onSegmentChange(name)`, `@onFilterChange(text)`, `@onStep(-1 or 1)`, `@onSelect(event, order)`, `@onClose` | actions; `order` is the issue ids in the shown order, for the quick view's up / down | none |

## Look

- Header: previous day, the title with the total ("102 issues"), next day, pin, close: ghost icon-only
  `AppUi::Button`s with `aria-label`. On phones the panel opens straight as a sheet (`@peek={{false}}`), without the pin.
- Body: `FormFields::FieldSearch`, the segmented `app-ui-button-group` Due today / Starts today / Ongoing with counts, the
  list grouped by status of `AppUi::Calendar::EventRow` rows with the shared `Issue::Tooltip`. Only the list scrolls.
- List states: rows, skeleton, `AppUi::EmptyState` (nothing on the day / no match) and error with a retry.
- Footer: the segment count and "Open all N in Issues".
