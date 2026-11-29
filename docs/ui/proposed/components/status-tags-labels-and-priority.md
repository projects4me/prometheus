# Status, tags, labels and priority

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Small markers. A status always reads as a word; priority always has a label or tooltip.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::StatusLabel` | `app/components/app-ui/status-label.hbs` ✓ | [`public/ui-docs/app-ui-status-label.md`](../../../../public/ui-docs/app-ui-status-label.md) |
| `AppUi::Tag` | `app/components/app-ui/tag.hbs` ✓ | [`public/ui-docs/app-ui-tag.md`](../../../../public/ui-docs/app-ui-tag.md) |
| `.label` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `.badge` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `AppUi::PriorityIcon` | `app/components/app-ui/priority-icon.hbs` ✓ | — |
| `AppUi::AttachmentIcon` | `app/components/app-ui/attachment-icon.hbs` ✓ | — |

![Status, tags, labels and priority](img/status-tags-labels-and-priority.png)

The image shows, top to bottom: Status; Tag variants; Label and badge; Priority; Attachments.

## Options

| Option | Values | Default |
|---|---|---|
| `StatusLabel @status` | status name | — |
| `Tag @variant` | default \| primary \| info \| success \| warning \| danger | `default` |
| `Tag @fill` | tint \| solid | `tint` |
| `Tag @colorKey` | hash → palette colour | — |
| `Tag @onRemove` | shows × | — |
| `PriorityIcon @priority` | blocker \| critical \| high \| medium \| low \| lowest | — |
| `AttachmentIcon @mime` | mime type | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long tag | Tags stop at 180px and cut off with “…”; the tooltip shows the full text. |
| Custom status name | Statuses never cut off; the row wraps instead. |
