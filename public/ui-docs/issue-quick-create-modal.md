## Overview

`Issue::QuickCreateModal` is the Add Issue dialog of the task board, as a component: an `AppUi::Modal` with subject, description, type, status (read only), priority, start and end date. The board uses it from each lane's add button; the Calendar will use it to add an issue on a day.

- **Presets**: `@defaults` sets fields on the new issue (status, milestone, dates); the component adds the current user as owner, reporter and assignee in the open project.
- **Save**: goes through `@save`, with a progress toast and a success or error toast. On success it calls `@onCreated` with the issue and then `@onClose`. A failed save keeps the dialog open with the values.
- **Draft**: an issue that was not saved is dropped when the dialog closes.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @defaults | Object | none | Fields to preset on the new issue: statusId, status, milestoneId, startDate, endDate |
| @statuses | Array | none | The project's issue statuses |
| @issueTypes | Array | none | The project's issue types |
| @membersList | Array | none | Members offered for mentions in the description |
| @validateField | Function | required | The page's field validator |
| @selectStatic | Function | required | Sets a plain value on the issue |
| @selectRelated | Function | required | Sets a picked option's value on the issue |
| @message | Object | none | The page's validation messages (issueCreate) |
| @search | Task | none | Issue search for references in the description |

## Events

| Callback | Payload |
|---|---|
| @save | action name, model name, the issue, false; returns a Promise, rejects when Gaia refuses |
| @onCreated | the saved issue |
| @onClose | none; Cancel, Esc, or after a successful save |

## Do and Avoid

- Do put the new issue into your list in `@onCreated`.
- Do not add fields here: the dialog stays as the board had it.
