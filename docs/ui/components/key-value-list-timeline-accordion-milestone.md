# Key–value list, timeline, accordion, milestone

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Record details, activity and grouped content.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `.kv` | CSS classes / tokens (see [SCSS architecture](../scss-architecture.md)) | — |
| `AppUi::Timeline` | `app/components/app-ui/timeline.hbs` ✓ | — |
| `AppUi::Accordion` | `app/components/app-ui/accordion.hbs` ✓ | — |
| `AppUi::MilestoneOverview` | `app/components/app-ui/milestone-overview.hbs` ✓ | — |

![Key–value list, timeline, accordion, milestone](img/key-value-list-timeline-accordion-milestone.png)

The image shows, top to bottom: Key–value; Timeline; Accordion; Milestone overview.

## Options

| Option | Values | Default |
|---|---|---|
| `Timeline @activities / @dataKey` | grouped by date | — |
| `Accordion @sections / @canOpenMultipleSections` | — | `false` |
| `MilestoneOverview @milestone @payload @compact` | — | `false` |

## When it goes wrong

| Case | Rule |
|---|---|
| Long values | Values wrap anywhere; the key column keeps its width (100px on phones). |

## Classes (aprom-5146)

| Component | Root and parts |
|---|---|
| Key–value list | `.app-ui-key-value-list`, `__key`, `__value` (no template uses it yet; `.kv` was never in a template) |
| `AppUi::Timeline` | `.app-ui-timeline`, `__label`, `__date`, `__end`. The activity blocks (`components/activity-blocks/`) use `__icon` (tone modifiers `--info`, `--success`, `--warning`, `--danger`, `--related`), `__item`, `__time`, `__header`, `__body`. The root still keeps legacy `.timeline` / `.time-label` until AppUi::Timeline itself is rebuilt |
| `AppUi::Accordion` | `.app-ui-accordion`, `__section`, `__header`, `__title`, `__icon`, `__content`, `__body`, `__item`; state `is-open` |
| `AppUi::MilestoneOverview` | `.app-ui-milestone-overview`, `__header`, `__icon`, `__progress` (`--full`), `__info`, `__description`, `__times`, `__dates`; variant `--compact` |
