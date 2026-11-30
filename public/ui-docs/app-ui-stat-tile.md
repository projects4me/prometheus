## Overview

`AppUi::StatTile` shows one number at a glance on dashboards and overviews: an icon in a tone colour, a label, the value and, optionally, a progress bar. It replaces the `.info-box` classes. The progress bar is also available alone as `AppUi::StatTile::Progress`; the open/closed ring is `Charts::OpenClosedChart`, whose colours come from the colour tokens and follow the light and dark themes.

- **Tones**: `accent` (default), `ok`, `warn`, `danger`, `info`. Anything else is `accent`.
- **Progress**: pass `@progress` (0 to 100) to draw a bar; values outside the range are clamped. Variants: `default`, `done`, `danger`, `info`.
- **Long content**: the value wraps rather than overflows; the label is cut off and its full text is the tooltip.
- **Nothing yet**: the chart draws an empty ring, never a broken chart.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @tone | String | accent | accent, ok, warn, danger or info |
| @icon | String | none | An `AppUi::Icon` name |
| @label | String | none | What the number counts |
| @value | String or Number | none | The number shown large |
| @progress | Number | none | 0 to 100; draws a progress bar |
| @progressVariant | String | default | default, done, danger or info |

## Blocks

| Block | Meaning |
|---|---|
| default | Extra content under the value |

## Events

None.

## Do and Avoid

- Use one tile per number; group tiles in a row or a column with the page layout.
- Put the unit in the value ("12 h"), not in the label.
- Don't add `.info-box` markup in new code.
