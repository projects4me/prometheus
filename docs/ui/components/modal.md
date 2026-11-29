# Modal

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Overlays · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle + new options

A focused task on top of the page. The whole backdrop scrolls, so a long form scrolls as one page; the page behind is locked. On phones it opens full screen with the actions fixed at the bottom.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Modal` | `app/components/app-ui/modal.hbs` ✓ | [`public/ui-docs/modal.md`](../../../../public/ui-docs/modal.md) |

![Modal](img/modal.png)

The image shows, top to bottom: Form modal (md); Busy while confirming.

## Options

| Option | Values | Default |
|---|---|---|
| `@title / @titleParams` | translation key | — |
| `@confirmLabel / @confirm` | label / action; its result decides closing | — |
| `@closeLabel / @onClose` | Cancel; after any close | `Cancel` |
| `@leftLabel / @leftAction` | left footer button | — |
| `@disableSaveBtn / @removeConfirmBtn` | boolean | `false` |
| `@containerClass` | custom width (legacy) | — |
| `@size` **NEW** | sm 440 \| md 600 \| lg 880 \| xl 1120 | `md` |
| `@tone` **NEW** | default \| danger | `default` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## States

Each has a picture on the card: Confirm disabled until valid.

## When it goes wrong

| Case | Rule |
|---|---|
| Long content | The backdrop scrolls; header and footer scroll with the content (footer fixed on phones). Never a fixed-height box with its own scrollbar. |
| Long title | Titles wrap; the close button stays top-right. |

## Rules

- Esc, × and Cancel always close. Clicking the backdrop closes only when nothing has been typed.
- Focus moves into the modal and returns to the trigger on close.
- One modal at a time; a picker inside a modal renders in place.
