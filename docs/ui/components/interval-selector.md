# Interval selector

> **Phase 4 spec, in force.** Written with the issue detail screen (aprom-5154); see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Forms · **Today:** Exists; the masked "1h 30m" input that replaces it is a separate issue ([issue detail](../screens/issues/issue-detail.md), "New") · **Phase 4 change:** Keep

Three number inputs (days, hours, minutes) for a time log or an estimate. It sits at the top of the Log time and Estimate modals, above the date and the description.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `IntervalSelector` | `app/components/interval-selector.hbs` | none |

## Options

| Option | Values | Default |
|---|---|---|
| `@days` | 0–99 | `0` |
| `@hours` | 0–8 | `0` |
| `@minutes` | 0–60, step 5 | `0` |
| `@update` | action `(field, value)` | `required` |
