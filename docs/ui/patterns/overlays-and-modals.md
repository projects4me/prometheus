# Overlays and modals

> **Phase 4 spec, in force.** Components: [Modal](../components/modal.md), [Confirm dialog](../components/confirm-dialog.md),
> [Large modal and bottom sheet](../components/large-modal-and-bottom-sheet.md), [Dropdown](../components/dropdown.md),
> [Tooltip](../components/tooltip.md).

![Modal](../components/img/modal.png)

## Which overlay

| Need | Use |
|---|---|
| A focused task that blocks the page (create, rename, link, approve) | `AppUi::Modal`, `@size` sm 440 · md 600 (default) · lg 880 · xl 1120 |
| Confirm a destructive action | `AppUi::Modal @tone="danger"`; type-the-name for deleting a workspace, project, or a role in use |
| A short list of actions or choices | `AppUi::Dropdown` |
| Pick a record | `AppUi::Select` / `FormFields::FieldRelate`; inside a scroll area, an [anchored popover](anchored-popovers.md) |
| Look at an issue beside a board or list | [Issue quick view](issue-quick-view.md) (not a modal) |
| A hint on hover/focus | `{{tooltip}}` |
| Edit gantt dates on a phone | Bottom sheet (`Issue::EditSheet`, through `AppUi::GanttChart::EditSheet`) |

## Modal rules

- **The whole backdrop scrolls** (principle 3). The dialog is as tall as its content, top-aligned with 48px above;
  header and footer scroll with the content. The page behind is locked (`overflow: hidden` on the document while
  open). Never a fixed-height dialog with an inner scrollbar.
- **Phones (≤860px):** full screen (up to the viewport height), header fixed at the top, actions fixed at the
  bottom, content scrolls between them.
- **Closing:** Esc, × and Cancel always close. Clicking the backdrop closes only when nothing has been typed;
  otherwise it does nothing (no accidental loss). A dirty form asks "Discard changes?" on Esc.
- **Focus:** moves to the first field (or the dialog title) on open, is trapped inside, returns to the trigger on close.
- **One at a time.** A modal never opens another modal; use steps inside it. The only stacking allowed is a modal
  opened from the issue quick view. A select or picker inside a modal renders in place (`@renderInPlace`).
- **Busy:** while the confirm action runs, the confirm button shows a spinner and both buttons disable; the modal
  closes only when the action succeeds; a failure shows inline in the modal.
- **Titles wrap;** the close button stays top-right.
- Footer: secondary on the left of primary; primary is the only filled button; the danger tone makes it red.

## Menus and popovers

- Open on click (not hover); close on Esc, outside click, choosing an item, or opening another overlay.
- Position: below the trigger, flipped above or aligned right when there isn't room; never clipped by a scroll
  container (see [anchored popovers](anchored-popovers.md)).
- Keyboard: arrows move, Enter chooses, typing jumps to the first match.
- On phones, long menus and pickers open as a bottom sheet.

## Notifications panel and drawers

- The notifications panel floats over the right edge, full height, 380px (100% on phones), above the content
  (`--p4m-z-drawer`), and doesn't push the page.
- The phone sidebar is a drawer over a scrim; it closes on navigation, Esc or scrim click.
