# Comment

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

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

## Classes (aprom-5147)

| Component | Root and parts |
|---|---|
| `ConversationUi::CommentFrame` | `.conversation-ui-comment-frame`, `__body`, `__header`, `__author`, `__name` (cuts off, tooltip shows it whole), `__time` (right after the name and Agent tag), `__tools` (right). Shared by issue comments, thread comments, idea messages and the dashboard's weekly conversations |
| Comment list | `.conversation-ui-comment-list`: the container whose plain rows reach its edges with a divider between them; it replaces `.box-comments` |
| `ConversationUi::CommentItem` | `.conversation-ui-comment-item`, `__menu` (the ⋮ `AppUi::Dropdown`: Edit and Delete on your own comments, Copy link for all; `· edited` follows the time when `dateModified` is after `dateCreated`), `__delete-confirmation` |
| `ConversationUi::PendingComment` | `.conversation-ui-pending-comment` (`--failed`), `__status`, `__dots` |
| `ConversationUi::CommentComposer` | `.conversation-ui-comment-composer`, `__form`, `__field`; `ConversationUi::MessageBox` is `.conversation-ui-message-box`, `__actions` |

Legacy: `.box-comment`, `.box-comments` and `.comment-text` are moved to `error` in `lib/template-lint/compat-classes.mjs`
and deleted from `legacy/components/_widgets.scss` (and the `.box-comments .text-muted` rule from `_utilities.scss`).
Still used by templates, so they stay: `.timeline`, `.time-label` (AppUi::Timeline; the activity blocks moved to
`.app-ui-timeline__*` in aprom-5178), `.user-block` (project overview), `.users-list*`, `.products-list`,
`.product-list-in-box`; `.login-box*`, `.login-logo` and `.error-*` stay for the screens in step 7.
