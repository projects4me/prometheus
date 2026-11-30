# Empty, error and loading

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

What a region shows when it has nothing, failed, or is still loading. Skeletons hold the final size so nothing jumps.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::EmptyState` | `app/components/app-ui/empty-state.hbs` ✓ | [`public/ui-docs/app-ui-empty-state.md`](../../../public/ui-docs/app-ui-empty-state.md) |
| `AppUi::ErrorState` | `app/components/app-ui/error-state.hbs` ✓ | — |
| `QuickList @error` | `app/components/quick-list/index.hbs` ✓ | [`public/ui-docs/quick-list.md`](../../../public/ui-docs/quick-list.md) |
| `AppUi::Loader` | `app/components/app-ui/loader.hbs` ✓ | — |
| `AppUi::Skeleton::*` | `app/components/app-ui/skeleton/` ✓ | — |

> Skeletons exist per page type in `app/components/app-ui/skeleton/` (`list-view`, `issue-detail`, `kanban-board`, `gantt`, `form`, `calendar`, …). Reuse them; a new page type gets a new skeleton beside them.

![Empty, error and loading](img/empty-error-and-loading.png)

The image shows, top to bottom: Empty with next step; Error with retry; Loader; Skeletons.

## Options

| Option | Values | Default |
|---|---|---|
| `EmptyState @icon / @message` | — | `info-circle` |
| `EmptyState <:action>` | next step | — |
| `ErrorState @message / @onRetry` | message (default "Something went wrong."); the Try again button shows only with `@onRetry` | — |
| `Loader @variant` | inline \| overlay | `inline` |
| `Skeleton kind` | list \| table \| form \| detail \| cards \| board, plus the 15 route skeletons | — |

## Rules

- Empty states say what is missing and offer the next step (create, clear filters, invite).
- Errors say what failed and offer Try again; never a stack trace.
