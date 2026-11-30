# Blocked-by label

> **Phase 4 spec, in force.** Written with the issue detail screen (aprom-5154); see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Status · **Today:** Exists, restyled in Phase 4 · **Phase 4 change:** Restyle

The red "Blocked by #N" pill shown in the issue head when the issue has open blockers.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `Issue::BlockedByLabel` | `app/components/issue/blocked-by-label.hbs`: loads the blockers through `services/issue-relations.js` and reloads when `@refreshKey` changes | none |
| `Issue::BlockedByTag` | `app/components/issue/blocked-by-tag.hbs`: the pill (an `AppUi::Tag` with `@variant="danger"`) | none |

## Options

| Option | Values | Default |
|---|---|---|
| `@issue` | the issue (label) | `required` |
| `@refreshKey` | any value; a change reloads the blockers (label) | — |
| `@blockers` | blockers to show (tag) | — |
| `@projectId` | project of the links (tag) | — |

## When it goes wrong

| Case | Rule |
|---|---|
| No open blocker | Nothing renders. |
| Many blockers | The first few show as links, the rest as "+N". |
| Phones (≤600px) | The pill drops to its own line under the meta row. |
