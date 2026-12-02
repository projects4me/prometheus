# Issue quick create modal

> Extracted from the task board's Add Issue dialog (aprom-5213), no visual change. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Lived inside `AppUi::TaskBoard::Milestones` · **Phase 4 change:** None (extracted as-is)

An `AppUi::Modal` to add an issue: subject, description, type, status (read only), priority, start and end date. The board opens it from a lane's add button with the lane's status and the milestone; the Calendar will open it for a day.

## Components

| Component | Where it is |
|---|---|
| `Issue::QuickCreateModal` | `app/components/issue/quick-create-modal.hbs` ✓ |

## Options

| Option | Values | Default |
|---|---|---|
| `@defaults` | presets: `statusId`, `status`, `milestoneId`, `startDate`, `endDate` | none |
| `@statuses`, `@issueTypes` | the project's statuses and issue types | — |
| `@membersList`, `@search` | mentions and issue references in the description | — |
| `@validateField`, `@selectStatic`, `@selectRelated`, `@message` | the page's field helpers, as the board passes them | — |
| `@save(name, model, issue, false)` | saves the issue; a promise that rejects when Gaia refuses | — |
| `@onCreated(issue)` | called after the save | — |
| `@onClose` | closes the dialog; also called after a successful save | — |

## Rules

- Built from `AppUi::Modal`, `AppUi::Editor` and `FormFields::*` only; no markup of its own beyond the field wrapper `.task-board__modal-fields`.
- A failed save keeps the dialog open with the values and shows an error toast.
- An unsaved issue is dropped when the dialog closes.
