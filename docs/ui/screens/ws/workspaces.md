# Workspaces

> **Phase 4 spec, in force.** Canvas artboard `Workspaces`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.workspaces.index` (`/app/workspace`), from `app/router.js`. Create is a modal (`Workspace::CreateDialog`) opened from the list. |
| Today | `app/templates/app/workspaces/index.hbs` (`AppUi::Box`, `AppUi::ListToolbar`, `EzSearch`, `AppUi::DataTable`, `AppUi::Pager`); columns in `controllers/app/workspaces/index.js` |
| Page pattern | list |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/workspaces-desktop.png) | ![Phone](img/workspaces-phone.png) |

## Purpose
See the workspaces (groups of projects that share an environment and agents), open one, or create one.

## Regions
1. **Page head**: title "Workspaces" and **New workspace** (primary, [Button](../../components/button.md)) opening `Workspace::CreateDialog` (needs `workspace.create`). Breadcrumb Workspaces. The sidebar shows Workspaces as a top-level item ([Sidebar](../../components/sidebar.md)); today it sits under Projects in the nav metadata (`views.nav.menu.project.workspaces`).
2. **List box** ([Box](../../components/box.md) → `AppUi::Box`, primary, no padding):
   - top: [List toolbar](../../components/list-toolbar-and-pager.md) → `AppUi::ListToolbar` with search. The canvas draws a plain search field; keep today's `EzSearch` ([Search and filters](../../components/search-and-filters.md)), which renders as that field;
   - body: [Data table](../../components/data-table.md) → `AppUi::DataTable`, columns Name (main, sortable, link), Short code (code), Projects (right-aligned number), Members, Created by (`AppUi::UserChip`), Created on; a row "more" [Dropdown](../../components/dropdown.md);
   - footer: `AppUi::Pager`.

## Data
- `store.query('workspace', { query, sort, order, page, limit })` as the existing route does; `projectCount`, `memberCount`, `createdUserName`, `dateCreated` are on the model.
- Query, sort and page in the URL (`UrlState`).
- No live updates.

## Interactions
- Name click: `app.workspace.index` (`/app/workspace/:shortcode`). Today the name is plain text (`data-test-workspace-name`), so this adds the link.
- Row menu: Settings (`app.workspace.settings`, needs `workspace.update`) and Delete (`app.workspace.settings.delete`, needs `workspace.delete`). Only actions that exist today.
- Header sort on every column, as today (sort keys in the controller).

## States
- Loaded: as above.
- Loading: table skeleton rows.
- Empty (no workspaces): `AppUi::EmptyState` ([Empty, error and loading](../../components/empty-error-and-loading.md)) titled "No workspaces yet", text "Group related projects so they share an environment and agents.", button **New workspace**.
- Empty search: "No workspaces match." with Clear search.
- Error: empty state with Retry.

## Phone and tablet
- ≤600px: rows stack into cards (name + menu, then code and project count). Members, Created by and Created on hide. New workspace stays in the page head, full width under the title.

## Edge cases
- Long workspace names wrap anywhere; short codes never wrap (they are ≤10 characters).
- Large counts use thousands separators.

## Change from today
- Done (aprom-5172): the AdminLTE content header became `AppUi::PageHead`; the New button moved from the toolbar's selection slot to the page head. The name is a link to `app.workspace.index` (aprom-5731). New workspace opens `Workspace::CreateDialog` over the list and `/app/workspace/create` is removed (aprom-5736). The row menu and the avatar stack are still New.
- Members column: the canvas shows an avatar stack; today it is `memberCount`. Show the count with the stack only if the data is there (see New).
- Created by: today plain `createdUserName`; becomes a user chip (needs `createdBy` loaded, it is a `belongsTo` on the model).

## New (needs its own issue)
- Member avatar stack per row: needs a few `workspacemember` users per workspace (a separate query per page of rows), not loaded today.
- Row actions menu (today there are no row actions).
