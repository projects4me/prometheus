# Tabs and breadcrumb

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

Tabs switch panes inside a box; the breadcrumb shows the path below the project.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Tabs` | `app/components/app-ui/tabs.hbs` ✓ | [`public/ui-docs/tabs.md`](../../../public/ui-docs/tabs.md) |
| `BreadCrumb` | `app/components/bread-crumb.hbs` ✓ (classes `bread-crumb`, `bread-crumb__list`, `__item`, `__link`; the current item has `aria-current="page"`) | — |

![Tabs and breadcrumb](img/tabs-and-breadcrumb.png)

The image shows, top to bottom: Tabs with counts and tools; Breadcrumb.

## Options

| Option | Values | Default |
|---|---|---|
| `@active / @onChange` | tab name | `first` |
| `Tab @name / @count` | — | — |
| `Pane @name` | renders only while active | — |

## Blocks

<:tabs> <:panes> <:tools>

## When it goes wrong

| Case | Rule |
|---|---|
| More tabs than space | The tab row scrolls sideways inside itself, keeping the active tab in view. A vertical wheel scrolls it sideways while it can move; a ‹ and › button (`app-ui-tabs__scroll`, `aria-label`, `AppUi::Icon`) shows at each end while the row overflows (dimmed when there is nothing more that way), scrolls by about a row width and is hidden at phone width. |

## Behaviour (as built, aprom-5143)

- Classes: `app-ui-tabs`, `__bar`, `__list`, `__tab` (`--active`), `__count`, `__tools`, `__panes`, `__pane`. Tab and pane ids are
  generated per instance so `aria-controls` and `aria-labelledby` match.
- Keyboard: the active tab has `tabindex="0"`, the others `-1`; Left/Right wrap around, Home/End jump, and the tab reached opens.
- The breadcrumb is a `nav` (`aria-label` from `components.breadCrumb.label`) with an `ol`; it sits in the header and a long path is cut with "…".
- Legacy: `.breadcrumb`, `.nav-divider` and `.pagination` are deleted from `legacy/components/_nav.scss` and moved to `error`. `.nav`,
  `.nav-tabs`, `.nav-tabs-custom`, `.tab-content`, `.tab-pane`, `.nav-pills` and `.nav-stacked` stay: the Task Board, Gantt phone tabs,
  idea plan box, workspace settings, skeletons, settings and wiki navigation still use them.
