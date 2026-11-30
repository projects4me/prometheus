# Settings sub-navigation

> **Phase 4 spec, in force** (aprom-5162). Written from the settings screen spec and the migration list §5; the canvas library has no card for it. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** markup in `app/templates/app/settings.hbs` (not a component) · **Phase 4 change:** Restyle, one navigation (design system §1a.6)

The grouped list of settings pages beside the Settings page (Access, Projects, System). Each entry is a route.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| Settings frame and sub-navigation | `app/templates/app/settings.hbs` ✓ (loading state: `settings-loading.hbs`) | this page |

> Styles: `app/styles/pages/setting-misc/settings.scss`, under `.settings-frame` and `.settings-nav`.

## Options

| Input | Values |
|---|---|
| Items | `settingsItems` of the Navigation metadata, read by `routes/app/settings.js`; an item shows only when the user has its `aclContext` |
| Item | `{ name, route, icon, label }`; the current route's item carries `settings-nav__item--active` and `aria-current="page"` |

## Layout

- Desktop: a 220px column of grouped lists beside the outlet, in the narrow (1040px) page container.
- At 860px and below: the groups join into one scrolling tab strip above the content; group headings hide and each
  link is a `--p4m-tap` high target. This is the tab strip of the canvas; there is no second in-page tab card.
- Link labels wrap anywhere.

## Rules

- One navigation for the area: pages never draw their own tabs for the sibling pages.
- A page the user can't access has no item; a direct URL goes to `app.access-denied` (route guard).
- The shell renders `AppUi::PageHead` with the title "Settings"; the pages below it start with their boxes.
