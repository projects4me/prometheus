# Floating feedback

> **Proposed (Phase 4), not yet in force.** Components: [Toast](../components/toast.md) (**new**),
> [Banner](../components/banner.md) (**new**), [Callout and alert](../components/callout-and-alert.md),
> [Empty, error and loading](../components/empty-error-and-loading.md).

Principle 1: nothing that appears after the page has loaded may push the content. Principle 11: feedback stays
close to the action.

| Toast | Banner |
|---|---|
| ![Toast](../components/img/toast.png) | ![Banner](../components/img/banner.png) |

## Which kind

| What happened | Use | Where |
|---|---|---|
| A field is wrong | Field message | Under the field, in its reserved line ([forms](forms-and-validation.md)) |
| An action succeeded ("Issue moved to In Review") | Toast, with **Undo** when the action can be undone | Bottom-right (bottom-centre on phones), stacked, max 3 |
| An action failed and the user can retry | Toast (danger) with **Retry**, or inline error in the region | Same |
| An ongoing condition (timezone differs, offline, read-only, maintenance) | Banner | Floats over the top of the content under the header; never pushes the page |
| Static guidance that is part of the page ("Click a card to open its quick view") | Callout | In the page flow (it's there on load, so it doesn't jump) |
| A region couldn't load | Error state with **Try again** | Inside that region |
| Nothing to show | Empty state with a next step | Inside that region |

## Toast rules

- Success and info toasts auto-dismiss after 5s; the timer pauses on hover and focus. Danger toasts stay until closed.
- Text is one short sentence; the action is one button. No toast for things the user can already see changed,
  unless it offers Undo.
- Announced with `role="status"` (danger: `role="alert"`).
- Today toasts come from Messenger through the notifications service; `AppUi::Toast` replaces it (keep the
  service as the API so callers don't change).

## Banner rules

- One banner at a time; a higher-severity one replaces a lower one.
- It sits at `--p4m-z-toast`, under the header, over the content, with a close button (or the actions that resolve
  it, like the timezone prompt's **Use Asia/Karachi** / **Keep**).
- Dismissed banners stay dismissed for the session.

## Loading

- Page and region loading use the skeleton of the same shape (`AppUi::Skeleton::*`), so the content replaces it
  without moving.
- Button actions show a spinner in the button and disable it; the button keeps its width.
