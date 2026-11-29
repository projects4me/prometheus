# Callout and alert

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Inline messages that belong to a section: a form error summary, a warning inside a modal, a tip.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `.callout` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `.alert` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |

![Callout and alert](img/callout-and-alert.png)

The image shows, top to bottom: Variants.

## Options

| Option | Values | Default |
|---|---|---|
| `variant` | info \| warning \| danger \| success | `info` |
| `title` | optional bold first line | — |
| `actions` | buttons on the right | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long text and actions | Text wraps; actions drop below on narrow widths. |
