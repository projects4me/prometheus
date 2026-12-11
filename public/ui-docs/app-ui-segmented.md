## Overview

`AppUi::Segmented` switches between two or more options, for example the Project and People views of the Threads page. It is a bordered row of options with square edges, and the selected option sits on the muted surface. It is a radiogroup: the arrow keys, Home and End move to an option and select it. Taps are 44px at 860px and below. Use `AppUi::Tabs` when each option has its own pane.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `@options` | array | required | Objects with `value`, `label`, an optional `icon` and an optional `route` |
| `@value` | string | none | The value of the selected option |
| `@onChange` | action | none | Called with the value of the option chosen |

## Blocks

| Block | Yields | Meaning |
|---|---|---|
| none | | |

## Events

| Callback | Payload |
|---|---|
| `@onChange` | the value of the option chosen |

## Classes and test selectors

| Element | Class | Test selector |
|---|---|---|
| Group | `.app-ui-segmented` | `[data-test-segmented]` |
| Option | `.app-ui-segmented__option` | `[data-test-segmented-option]`, `[data-segmented-value]` |

## Do and Avoid

### Do

- Use two to five options with short labels.
- Give an option a `route` when each view has its own URL.

### Avoid

- Do not use it for panes of content; that is `AppUi::Tabs`.
- Do not use it for a single on/off choice.
