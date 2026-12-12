# Task board Move

> **Phase 4 spec, in force** (aprom-5152). Written from the board screen spec and the component's code; the canvas library has no card for it. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists, without a library entry · **Phase 4 change:** none (kept as is)

The keyboard and touch alternative to dragging a card: a small modal ("Move #N", `AppUi::Modal @size="sm"` look) that changes an issue's status, priority, assignee, type and milestone in one save. It opens from the card's Move button and from the quick view.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::TaskBoard::MoveIssue` | `app/components/app-ui/task-board/move-issue.hbs` ✓ | this page |

> Styles: `app/styles/components/app-ui/task-board/move-issue.scss` (root class `.board-move-issue`).

## Options

| Option | Values | Default |
|---|---|---|
| `@issue` | the card's issue record | — |
| `@statuses` | the project's statuses, in lane order | — |
| `@members` | the project's people and agents (assignee list, searchable) | — |
| `@issueTypes` | the project's issue types (type list, searchable) | — |
| `@milestones` | the board's milestones, Backlog included (searchable) | — |
| `@onSave(changes)` | called with only the changed fields; returns a promise of true when saved. The modal stays open when it resolves false | — |
| `@onClose` | closes the modal without saving | — |

## Behaviour

- Five sections: Status, Priority, Assigned to, Type, Milestone (aprom-5522 added Priority and Type, the fields a Task Board row can stand for). The current value is marked "Current"; a picked one gets a check.
- Save is disabled until something changed. Saving with no change is not possible.
- The caller does the saving (`moveIssue` on the board controller); a failed save keeps the modal open and the controller shows a toast.

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject | Wraps anywhere in the modal header line. |
| Save fails | The modal stays open with the picks kept; a toast says why. |
| Read-only (no `issue.update`) | The Move button is not shown. |
