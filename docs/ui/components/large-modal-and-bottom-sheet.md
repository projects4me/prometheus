# Large modal and bottom sheet

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Overlays · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

File preview and the profile picture cropper use the large size; the issue edit sheet is a bottom sheet on phones.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Modal @size=lg` | `app/components/app-ui/modal.hbs` ✓ | [`public/ui-docs/modal.md`](../../../public/ui-docs/modal.md) |
| `Issue::EditSheet` | `app/components/issue/edit-sheet.hbs` ✓ | [`public/ui-docs/issue-edit-sheet.md`](../../../public/ui-docs/issue-edit-sheet.md) |

![Large modal and bottom sheet](img/large-modal-and-bottom-sheet.png)

The image shows, top to bottom: File preview (lg).

## Built (aprom-5210)

`Issue::EditSheet` (`app/components/issue/edit-sheet.{hbs,js}`, styles `app/styles/components/issue/edit-sheet.scss`)
was lifted from the Gantt's edit sheet: the head, error callout, dates, shift buttons, duration line, Save / Cancel and
Open issue, plus status, assignee, milestone and an optional comment (posted with
`utils/issue/issue-comment-writer.js`). The options come from the caller (`@statuses`, `@members`, `@milestones`;
mapped by `utils/issue/issue-field-options.js`, shared with `Issue::QuickView`). `AppUi::GanttChart::EditSheet` is
now a thin wrapper: `@datesOnly`, `@onSave` through the controller's `updateIssueDates`, and its Depends on / Blocks
boxes in `<:extra>`. Library entry: `/app/developer/components/issue-edit-sheet`.

### Classes

`.issue-edit-sheet` is added to the modal root; parts: `__head`, `__subject`, `__muted`, `__dates`, `__shift`,
`__fields`. The Gantt adds `.gantt-edit-sheet` and styles its sections (`.gantt-edit-sheet-link`,
`.gantt-edit-sheet-muted`) under it.
