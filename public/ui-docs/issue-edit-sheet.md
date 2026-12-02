## Overview

`Issue::EditSheet` edits an issue in a popup: a modal on desktop, a bottom sheet on phones (from the tablet breakpoint down it is pinned to the bottom edge, as high as its content up to 90% of the screen, and scrolls as one). The Gantt uses it for an issue's dates; the Calendar will use it with every field.

- **Head**: the status label (and the percent done when the caller passes `@progress`) and the subject.
- **Dates**: start and end, four shift buttons (−1 week, −1 day, +1 day, +1 week) that move both dates, and the duration line ("4 days long"). Save is disabled while a date is missing or the end is before the start.
- **Fields**: status (options render the status label), assignee (with avatars), milestone and an optional comment. The caller passes the options. `@datesOnly` hides them.
- **Extra**: the `<:extra>` block holds the caller's own sections, below the fields (the Gantt's Depends on / Blocks boxes).
- **Save**: writes the changed fields and saves the issue, then posts a non-empty comment on the issue. With `@onSave` the caller saves the issue instead. A refused save puts the issue's values back and shows Gaia's message in the sheet; a refused comment keeps the text so Save posts it again. A second Save while one is running is dropped and the button is disabled.
- **Footer**: Open issue on the left; Cancel and Save on the right.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @issue | Issue | required | The issue to edit |
| @statuses | Array | none | The status options: issue status records (id, name) |
| @members | Array | none | The assignee options: project members, people and agents |
| @milestones | Array | none | The milestone options |
| @datesOnly | Boolean | false | Hides status, assignee, milestone and comment |
| @progress | Number | none | Percent done, shown next to the status |
| @saveLabel | String | `components.issueEditSheet.save` | Translation key of the Save button |
| @saveErrorKey | String | `components.issueEditSheet.saveError` | Translation key shown when a refused save carries no message from Gaia |
| @error | String | none | The caller's error, shown when the sheet has none |
| @containerClass | String | none | Extra class on the modal root, to scope the caller's section styles |

## Events

| Callback | Payload |
|---|---|
| @onSave | issue, values (`{ startDate, endDate }` plus status, assignee, milestone unless `@datesOnly`); returns a Promise; rejecting keeps the sheet open, so roll the issue back first |
| @onComment | issue, text; posts the comment instead of the sheet; returns a Promise, rejecting keeps the sheet open |
| @onSaved | issue; after the issue and the comment saved |
| @onOpenIssue | issue; the Open issue button |
| @onClose | none; Cancel, Esc, or after a successful Save |

## Blocks

| Block | Meaning |
|---|---|
| `<:extra>` | The caller's sections, below the fields |

## Do and Avoid

- Use it to change an issue's schedule and its main fields from a board, gantt or calendar without leaving the page.
- Pass the options the page already loaded; the sheet loads nothing itself.
- Put caller-specific sections in `<:extra>` and style them under your `@containerClass`.
- Don't open another overlay from it except a modal that stacks on top (the Gantt's Add dependency).
