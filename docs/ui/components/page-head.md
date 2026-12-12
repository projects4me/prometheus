# Page head

> **Phase 4 spec, in force** (aprom-5118). Written from the design system §5 and the migration list §5; the canvas library has no card for it. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Navigation · **Today:** New (pages draw their own `content-header` section) · **Phase 4 change:** New component

The title row at the top of every page, inside the page container: the title, an optional meta line, the page's actions on the right and, on phones, a back button. Screens move onto it in their own Phase 4 issues.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::PageHead` | `app/components/app-ui/page-head.hbs` ✓ | `public/ui-docs/app-ui-page-head.md`, Component Library entry `page-head` |
| Page container | `AppLayouts::ApplicationContent` (`app/components/app-layouts/application-content.hbs`) ✓ | this page, "Page container" |

> Styles: `app/styles/layout/page-container.scss` (the page head is part of how the shell frames a page, scss-architecture §1).

## Options

| Option | Values | Default |
|---|---|---|
| `@title` | translated text; the `title` block replaces it (a record number with its name, a status tag) | — |
| `@meta` | one line of translated text; the `meta` block replaces it (counts, dates, a status) | none |
| `actions` block | the page's buttons and menus (`AppUi::Button`, `AppUi::Dropdown`) | none |
| `@backRoute`, `@backModels` | the route (and its models) the phone back button opens; no back button without it, or while one of the models is missing (null or undefined) | none, `[]` |
| `@backLabel` | the back button's accessible name | "Back" |

## Layout

- The title wraps anywhere (`overflow-wrap: anywhere`) and never cuts off. Size: `--p4m-font-size-page-title`
  (`--p4m-font-size-title` at ≤600px), weight `--p4m-font-weight-page-title`.
- The meta line sits under the title in muted small text.
- The actions sit on the right of the title. When the row is too narrow they wrap below the title, never onto
  their own row while they fit beside it.
- The back button is an icon button (`--p4m-tap` square) before the title, shown only at ≤600px.

## When it goes wrong

| Case | Rule |
|---|---|
| Long title | Wraps onto more lines; the actions stay beside it while they fit, then wrap below. |
| Many actions | They wrap among themselves; put rarely used ones in an `AppUi::Dropdown`. |
| No title yet (loading) | The page's skeleton draws the title line; don't render an empty page head. |

## Rules

- One page head per page, as the first element of the page.
- Project pages render no header, breadcrumb or page frame of their own beyond the page head: the shell provides
  them.
- Detail, create and edit pages pass a `@backRoute` to their list.
- On phones (≤600px) the actions stay on the title row, right-aligned, at their natural width and the tap height;
  they share the row only when the whole title (and meta line) fits beside them unwrapped. A longer title takes the
  full row and the actions wrap to the next line, still right-aligned and not stretched, so they never squeeze it.
- Filters and tabs never go in the actions: they belong to the list toolbar or the tabs.

## Page container

`AppLayouts::ApplicationContent` is the `main` landmark; the **page root** inside it wraps the route outlet.

- **Page class.** The page root carries a class derived from the router's current route name, updated on every
  transition: `page-` plus the route name without `app.`, dots and underscores as dashes
  (`app.project.issue.index` → `page-project-issue-index`, `app.project.loading` → `page-project-loading`).
  Page styles (`pages/<module>/`) scope under it; templates never set it by hand.
- **Width.** Centred, at most `--p4m-page-width` (1360px) by default;
  `app-layouts-application-content__page--wide` (no maximum: the pages listed in `WIDE_ROUTES`, e.g. board, gantt, calendar, project overview, issue detail, roles) and
  `app-layouts-application-content__page--narrow` (`--p4m-page-width-narrow`, 1040px: forms, settings). The width
  comes from the route name too (`WIDE_ROUTES`, `NARROW_ROUTES` in `app/utils/page-frame.js`); a screen adds its
  route there when it moves onto the Phase 4 layout.
- **Padding.** `--p4m-page-gutter` (24px) around the page, `--p4m-page-gutter-phone` (16px) at ≤600px. The footer
  uses the same gutter.
