# Calendar agenda list

> **Phase 4 spec, in force.** See the [component index](README.md), the [design system](../design-system.md) and the
> [Calendar screen](../screens/issues/calendar.md).

**Group:** Display · **Today:** New component · **Phase 4 change:** New component

The phone view of the calendar (860px or less): a list of the month's events instead of the grid.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Calendar::Agenda` | `app/components/app-ui/calendar/agenda.js`; rows in `app/utils/calendar/agenda.js` | [`public/ui-docs/app-ui-calendar-agenda.md`](../../../public/ui-docs/app-ui-calendar-agenda.md) |

> Built in aprom-5207 (Component Library: Display → Calendar::Agenda). Visual target:
> [`img/calendar-phone.png`](../screens/issues/img/calendar-phone.png). The page wiring comes with its own issue.

## Options

| Option | Values | Default |
|---|---|---|
| `@date` | any day of the month, `YYYY-MM-DD` | today |
| `@events` | events of `utils/calendar/events.js` | `[]` |
| `@onSelectEvent` | action(event): a row that is not a link | — |

## Built from

- `AppUi::StatusLabel`, `AppUi::UserChip` (`xs`: the assignee's avatar and name) and `AppUi::Icon` (milestone flag).
- `LinkTo` for a read-only issue (its page); `AppUi::Button` (`link` variant) as the row of any other event.
- `AppUi::EmptyState` for "Nothing scheduled this month.", used as it is (it has no size option).
- New markup: the list and the row layout only (`app/styles/components/app-ui/calendar/agenda.scss`).

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject | Wraps anywhere; the row grows. |
| Issue over several days | Listed once, on its first day inside the month (an Oct 28 – Nov 3 issue is listed on Sun 01). |
| Event outside the month | Not listed. |
| No events | The empty state. |

## Rules

- Rows are at least 44px tall and the whole row is the tap target.
- The day is muted with tabular figures; the status is text, never colour alone.
