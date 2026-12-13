# AppUi::SidePanel

## Overview

`AppUi::SidePanel` is the panel surface that opens beside a board, a chart, a list or a calendar: the issue quick view
today, the calendar's day list next. It owns the surface and its behaviour; the caller draws what is in it.

- **Layout**: over 860px it floats over the right side of the caller's container (440px, `--p4m-shadow-2`,
  `--p4m-z-dropdown-raised`, above the page's search bars), starting below the fixed app header, so nothing on the page
  moves. Pinned, it docks as a column of the caller's flex row and the page
  reflows. Up to 860px (`viewport.isTablet`) it renders at the end of the body: a peek bar at the bottom first, then a
  full-screen sheet; × in the sheet goes back to the bar. With `@peek={{false}}` the sheet opens at once.
- **Pin**: the header block's `togglePin` docks or floats it and keeps the choice in the browser under `@pinKey`, so
  each kind of panel remembers its own. `@pinned` overrides the stored choice.
- **Keyboard and focus**: focus moves into the panel on open (put `{{autofocus}}` on the title) and back to the
  element that had it on close. Esc closes (or goes back to the peek bar) unless focus is in a field; every other key
  goes to `@onKeydown`.
- **Container**: the floating panel is positioned against its nearest positioned ancestor, the app wrapper on a page
  that has none, and starts `--p4m-shell-header-height` below its top so the fixed app header never covers it. A
  caller whose own `position: relative` container already starts below the header (the Gantt's `.gantt-container`, a
  Component Library stage) sets `--app-ui-side-panel-inset-block-start: 0` on that container. No page stylesheet
  moves the panel. For the pinned column the container is a flex row.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @pinKey | String | none | Browser key of the pin choice; without it the choice lasts until reload |
| @pinned | Boolean | the stored choice | Docked as a column instead of floating |
| @peek | Boolean | true | Phones: the peek bar before the sheet |
| @labelledBy | String | none | Id of the title in the header block (the dialog's `aria-labelledby`) |
| @label | String | none | The dialog's `aria-label` when there is no title |
| @testHook | String | none | Adds `data-test-<hook>`, `-surface`, `-peek`, `-peek-open`, `-close`, `-panel` beside the panel's own `data-test-side-panel*` hooks; the root's holds the layout |

## Events

| Event | Payload | When |
|---|---|---|
| @onClose | none | The peek bar's ×, Esc, or `closeOrBack` outside the phone sheet |
| @onPinChange | pinned | `togglePin` |
| @onKeydown | event | Any key but Esc |

## Blocks

| Block | Yields | Content |
|---|---|---|
| `<:peek>` | none | The peek bar's content (inside the button that opens the sheet) |
| `<:header>` | `panel`: `togglePin`, `isPinned`, `isNarrow`, `layout`, `closeOrBack`, `close` | The title and the buttons; draw them with `AppUi::Button` (ghost, icon-only, `aria-label`, `aria-pressed` on pin; hide pin when `panel.isNarrow`) |
| `<:body>` | none | The scrolling content |
| `<:footer>` | none | Optional footer row |

## Example

```hbs
<AppUi::SidePanel @pinKey="calendar-day-panel-pinned" @labelledBy="day-panel-title" @onClose={{this.close}}>
  <:peek>{{this.dayLabel}}</:peek>
  <:header as |panel|>
    <h2 id="day-panel-title" tabindex="-1" {{autofocus}}>{{this.dayLabel}}</h2>
    {{#unless panel.isNarrow}}
      <AppUi::Button @variant="ghost" @size="sm" @icon="columns" @iconOnly={{true}} @onClick={{panel.togglePin}}
        type="button" aria-pressed={{if panel.isPinned "true" "false"}} aria-label={{t "…pin"}} />
    {{/unless}}
    <AppUi::Button @variant="ghost" @size="sm" @icon="times" @iconOnly={{true}} @onClick={{panel.closeOrBack}}
      type="button" aria-label={{t "…close"}} />
  </:header>
  <:body>…</:body>
</AppUi::SidePanel>
```

Used by `Issue::QuickView` (`@pinKey` `issue-quick-view-pinned`, `@testHook` `issue-quick-view`).
