# AppUi::Calendar::DayPanel

## Overview

A day's events in `AppUi::SidePanel` (pin key `calendar-day`, no peek bar on phones). Header: previous day, the title
with the total, next day, pin, close. Body: a filter, the segments Due today / Starts today / Ongoing with counts and the
segment's events grouped by status; only the list scrolls. Footer: the segment count and "Open all N in Issues".

The component owns no data: the events come down, and the segment, filter, step, selection and close go up. Give it
`@segment` and `@filter` to let the page keep them while an issue is open.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @date | String | none | The day, YYYY-MM-DD |
| @title | String | none | The heading, e.g. "Thu 17 December" |
| @events | Array | none | The day's events of `utils/calendar/events.js` |
| @statusOrder | Array | [] | Status names in display order |
| @search | String | none | The calendar's search, ANDed into "Open all" |
| @segment | String | the default segment | `due`, `starts` or `ongoing`, kept by the page |
| @filter | String | the panel's own | The filter text, kept by the page |
| @loading | Boolean | false | Shows the skeleton |
| @error | Boolean | false | Shows the error state |
| @onRetry | Function | none | The error state's retry |

## Events

| Event | Payload | When |
|---|---|---|
| @onSegmentChange | name | A segment was chosen |
| @onFilterChange | text | The filter changed |
| @onStep | -1 or 1 | Previous or next day |
| @onSelect | event, order | A row was chosen; `order` = issue ids in the shown order |
| @onClose | none | Close, Esc |
