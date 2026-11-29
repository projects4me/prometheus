# Banner

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** New component · **Phase 4 change:** New component

An ongoing condition: timezone mismatch, offline, read-only workspace. Floats under the header and never pushes the page.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Banner` | **new** | — |

> Not in the app today. The timezone prompt is the first user; it must float over the header, not push the page down.

![Banner](img/banner.png)

The image shows, top to bottom: Kinds.

## Options

| Option | Values | Default |
|---|---|---|
| `kind` **NEW** | warn \| info \| err | `warn` |
| `text` **NEW** | one or two sentences | — |
| `actions` **NEW** | up to two buttons | — |
| `dismissible` **NEW** | boolean | `true` |

Options marked **NEW** don't exist today; adding them is part of this component's Phase 4 issue.

## When it goes wrong

| Case | Rule |
|---|---|
| Narrow screen | Text and actions wrap; on phones the banner sits at the bottom. |
