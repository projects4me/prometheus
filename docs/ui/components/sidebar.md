# Sidebar

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Workspace, project and administration destinations. Collapses to an icon strip on desktop; a drawer on phones.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppLayouts::ApplicationSidebar` | `app/components/app-layouts/application-sidebar.hbs` ✓ | — |
| `AppUi::NavBar` | `app/components/app-ui/nav-bar.hbs` ✓ | — |

> The collapsed/open state stays in the `sidebar` service (`sidebar-preference` keeps the choice). Items are flat (no submenus) from the `Navigation` metadata. Collapsed, each item is an icon with a tooltip (no hover expand). On phones the sidebar is a 280px drawer: it closes on its close button, the scrim, Esc or a navigation, and keeps focus inside while open (`drawer-focus` modifier). Classes: `.app-layouts-application-sidebar`, `.app-ui-nav-bar`, `.app-ui-navbar-items` with `is-active`, `is-disabled`, `is-collapsed`, `is-open`.

![Sidebar](img/sidebar.png)

The image shows, top to bottom: Expanded; Collapsed strip.

## Options

| Option | Values | Default |
|---|---|---|
| `collapsed` | sidebar service state | `false` |
| `project group` | disabled until a project is selected | — |

## When it goes wrong

| Case | Rule |
|---|---|
| Long project name | The project heading cuts off with a tooltip. |
