# Task board card

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle + new options

One issue on the board: number, priority, subject (up to three lines), tags, due date, comments and assignee.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::TaskBoard::Milestones (card)` | `app/components/app-ui/task-board/milestones.hbs` ✓ | — |

> The card markup lives in `AppUi::TaskBoard::Milestones` today. Extract it as its own component only if the rule of three holds (design system R1); otherwise restyle it in place.

![Task board card](img/task-board-card.png)

The image shows, top to bottom: Default, blocked, dragging; Quick assignment: click the avatar.

## Options

| Option | Values | Default |
|---|---|---|
| `issue` | record | — |
| `blocked` | shows Blocked and a red edge | `false` |
| `dragging` | lifted with a shadow | `false` |
| `assignee picker` **NEW** | avatar is a button: search, Assign to me, people and agents, Unassigned | `on` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## When it goes wrong

| Case | Rule |
|---|---|
| Long subject and many tags | The subject clamps to three lines; tags wrap; the card never grows wider than its lane. |
