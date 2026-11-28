# Foundation stylesheet

Phase 3 of aprom-4999. The foundation replaced Bootstrap and AdminLTE (bootstrap-sass, AdminLTE and awesome-bootstrap-checkbox are no longer loaded or installed, aprom-5072) and is now the only source of the look. Each area has its own
file so many issues can work in parallel without touching the same file.

## Layout

`app/styles/foundation/_index.scss` is imported in `app/styles/app.scss` after the app's third-party imports (Font Awesome, Ionicons, power-select).

| File | Filled by |
|---|---|
| `base/_reset.scss` | the reset issue of aprom-4999 phase 3 |
| `base/_typography.scss` | the typography issue of aprom-4999 phase 3 |
| `shell/_layout.scss` | aprom-5058 (wrapper, header and header menus, content, footer) |
| `shell/_sidebar.scss` | aprom-5059 (sidebar, menu, collapsed icon strip, phone drawer, header toggle) |
| `grid/_grid.scss` | aprom-5060 |
| `components/_box.scss` | aprom-5061 |
| `components/_buttons.scss` | aprom-5062 |
| `components/_forms.scss` | aprom-5063 |
| `components/_tables.scss` | aprom-5064 |
| `components/_labels.scss` | aprom-5065 |
| `components/_nav.scss` | aprom-5066 |
| `components/_dropdown.scss` | aprom-5067 |
| `components/_modal.scss` | aprom-5068 |
| `components/_utilities.scss` | aprom-5069 |
| `components/_widgets.scss` | a widgets issue of aprom-4999 phase 3 |
| `vendor/_third-party.scss` | a third-party issue of aprom-4999 phase 3 |

Each empty partial names its owning issue in its header comment; update it when the issue is known.
Import order in `_index.scss`: base/reset, base/typography, shell/layout, shell/sidebar, then grid, components (box, buttons, forms, tables, labels, nav, dropdown, modal, utilities, widgets) and vendor/third-party.

## Comparing a change

1. Before: capture the pages and states the inventory lists for the area, on desktop and on phone, with the
   baseline tool (`docs/ui/baseline/README.md`).
2. After: rebuild and capture the same pages and states.
3. Compare. Only the pages and states the change touches need checking.
