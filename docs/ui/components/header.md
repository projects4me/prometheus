# Header

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** Exists as a component or CSS classes, without a library entry · **Phase 4 change:** Restyle

Menu button (phones), project switcher, breadcrumb, global search, New menu, theme, notifications and account. The same on every page. On phones (≤ 600px) the header is one row (menu, project, account; no breadcrumb) and search, New and the bell move into the phone tab bar at the bottom of the screen.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppLayouts::ApplicationHeader` | `app/components/app-layouts/application-header.hbs` ✓ | — |
| `AppLayouts::ProjectSwitcher` | `app/components/app-layouts/project-switcher.hbs` ✓ | — |
| `AppLayouts::NewMenuItems` | `app/components/app-layouts/new-menu-items.hbs` ✓ | The New menu's items, shared by the header and the tab bar |
| `AppLayouts::PhoneTabBar` | `app/components/app-layouts/phone-tab-bar.hbs` ✓ | [Shell, region 9](../screens/shell/shell.md#regions) |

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
- Phones (≤ 600px): the header hides search, New and the bell; the phone tab bar (Issues, Board, New, Search,
  Alerts) holds them. The tab bar hides while a page shows its own bottom action bar (`{{bottom-action-bar}}`).
- Phones show no breadcrumb; the project chip takes the freed width (at ≤ 767px the name truncates with an ellipsis; the code always stays visible).
- The breadcrumb never repeats the project; the switcher names it.
