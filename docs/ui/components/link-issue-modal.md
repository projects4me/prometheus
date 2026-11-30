# Link issue modal

> **Phase 4 spec, in force** (aprom-5153). Written from the gantt screen spec; the canvas library has no card for it. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists, without a library entry · **Phase 4 change:** Restyle (tokens, `AppUi::Button`, `AppUi::Box`)

An `AppUi::Modal` to search issues and link them to one issue: pick results, choose a relation per row (one relation for all on phones), then link.

## Components

| Component | Where it is |
|---|---|
| `Issue::LinkIssueModal` | `app/components/issue/link-issue-modal.hbs` ✓ |

## Options

| Option | Values | Default |
|---|---|---|
| `@issue` | the issue to link from | — |
| `@relation` | preselected relation (`blockedBy`, …) | none |
| `@onLinked` | called after the links are saved | — |
| `@onClose` | called on close | — |

## Rules

- Built from `AppUi::Modal`, `AppUi::Box` (the rows), `AppUi::Button` (relation buttons on phones, remove) and `FormFields::FieldRelate`.
- Errors per row and the notes use `.link-issue-error` and `.link-issue-note` (tokens only).
