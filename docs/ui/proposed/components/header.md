# Header

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Menu button (phones), project switcher, breadcrumb, global search, New menu, theme, notifications and account. The same on every page.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppLayouts::ApplicationHeader` | `app/components/app-layouts/application-header.hbs` ✓ | — |
| `AppLayouts::ProjectSwitcher` | `app/components/app-layouts/project-switcher.hbs` ✓ | — |

> Shell components live in `app/components/app-layouts/`; their styles in `app/styles/layout/` and `app/styles/components/app-layouts/`.

![Header](img/header.png)

The image shows, top to bottom: Desktop.

## Options

| Option | Values | Default |
|---|---|---|
| `@projects` | for the switcher | — |
| `@userProfile / @session` | — | — |
| `switcher` | chip with name; code only on phones | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long project name | The switcher cuts off at 240px with a tooltip; search shrinks before anything wraps. |

## Rules

- Opening the switcher, New menu, notifications or account menu closes the others.
- The breadcrumb never repeats the project; the switcher names it.
