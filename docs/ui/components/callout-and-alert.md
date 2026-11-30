# Callout and alert

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** `AppUi::Callout` (aprom-5129) · **Phase 4 change:** Restyle

Inline messages that belong to a section: a form error summary, a warning inside a modal, a tip.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Callout` | `app/components/app-ui/callout.hbs` ✓ | [`public/ui-docs/app-ui-callout.md`](../../../public/ui-docs/app-ui-callout.md) |
| `.callout`, `.alert` | Legacy classes in `legacy/components/_labels.scss`, kept until the screens move to `AppUi::Callout` | — |

![Callout and alert](img/callout-and-alert.png)

The image shows, top to bottom: Variants.

## Options

| Option | Values | Default |
|---|---|---|
| `variant` | info \| warning \| danger \| success | `info` |
| `title` | optional bold first line | — |
| `onDismiss` | shows a close button | — |
| `actions` block | buttons on the right | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long text and actions | Text wraps; actions drop below on narrow widths. |
