# Comment

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

One comment in a thread or on an issue. Agents carry an Agent label.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `ConversationUi::CommentItem` | `app/components/conversation-ui/comment-item.hbs` ✓ | — |

![Comment](img/comment.png)

The image shows, top to bottom: Person and agent.

## Options

| Option | Values | Default |
|---|---|---|
| `comment` | record | — |
| `actions` | edit, delete, copy link | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long name and pasted URL | The body wraps anywhere; the name cuts off with a tooltip. |
