# Projects

> **Phase 4 spec, in force.** Canvas artboard `Projects`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.projects.index` (`/app/project`): from `app/router.js` |
| Today | `app/templates/app/projects/index.hbs` (`EzSearch`, `FormFields::*`, `Project::MemberAvatars`, `AppUi::Modal`); controller extends `controllers/prometheus/list.js`; loading `app/templates/app/projects/index-loading.hbs` |
| Page pattern | list |
| Change | restyle · layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/projects-desktop.png) | ![Phone](img/projects-phone.png) |

## Purpose
Find a project and open it, start a new one, or manage projects in bulk.

## Regions
1. **Page head**: the title "Projects" and a primary "New project" [Button](../../components/button.md) (plus
   icon) on the right. It shows only with `project.create`.
2. **List box** ([Box](../../components/box.md), primary, no padding):
   1. [Tabs](../../components/tabs-and-breadcrumb.md) (`AppUi::Tabs`) with counts: All projects, Managed by me,
      Active.
   2. [List toolbar](../../components/list-toolbar-and-pager.md) (`AppUi::ListToolbar`): search
      ([Search and filters](../../components/search-and-filters.md) → `EzSearch`, with today's saved searches),
      a "Filter" button and the [Pager](../../components/list-toolbar-and-pager.md) (`AppUi::Pager`) on the right.
      The selection bar (select all, Delete, Mass update, Export, "Selected: N") appears under the toolbar when
      rows are checked.
   3. [Data table](../../components/data-table.md) (`AppUi::DataTable`) with a checkbox column. Columns:
      - Name: project tile, name link and short code under it. Sortable.
      - Workspace.
      - Open issues: right-aligned and sortable.
      - Active milestone.
      - Manager: [User chip](../../components/avatar-and-user-chip.md), `AppUi::UserChip`.
      - Status: `AppUi::StatusLabel`.
      - Members: avatar stack, `AppUi::Avatar` ×3 + "+N".
      - Modified.

      The last cell holds a row menu (⋮, [Dropdown](../../components/dropdown.md)).
3. **Delete confirm** ([Confirm dialog](../../components/confirm-dialog.md) → `AppUi::Modal @tone=danger`):
   "Delete project \<name\>?" / "Its issues, milestones, docs and threads are deleted for everyone. This can't be
   undone." The project name must be typed to confirm. Buttons: Cancel, Delete project.

## Data
- `store.query('project', …)` through `controllers/prometheus/list.js`: the EzSearch query, `page`, limit 20 (+1
  to know there is a next page), and `rels` for manager, members and workspace as today. The row fields come from
  `project` (`name`, `shortCode`, `status`, `openIssueCount`, `activeMilestoneName`, `workspace`, `manager`,
  `members`, `dateModified`).
- Tabs map to query clauses ANDed with the search. Managed by me: `(Project.projectManager : <me>)`. Active:
  `(Project.status : active)`. Tab counts need a count per tab (see New).
- The workspace filter stays (today's `workspaceOptions`), moved into the Filter menu.
- URL state (`UrlState`): `query`, `searchId`, `page`, `sort`, `order`, `tab`, `workspace`.

## Interactions
- Clicking a name opens `app.project` (the overview).
- Clicking a column header sorts (Name, Open issues).
- Search applies on Enter (EzSearch). Saved searches: pick, save (the "Save search" modal, as today) and update.
- **Filter** opens a dropdown with the workspace filter and status.
- **Row menu**: Open, Edit (`app.projects.edit` with the short code), Delete (opens the confirm). Each item
  follows its ACL (`project.update`, `project.delete`).
- **Selection bar**: select all on the page, Delete selected (confirm), Mass update (today's modal), Export
  (today's export dialog with relationship picker).
- **Pager**: ‹ › and the range "1–20 / 20+". It keeps the tab and the search.

## States
- **Loaded**: as in the image.
- **Loading**: `AppUi::Skeleton::ListView` rows inside the box. The tabs and toolbar stay usable.
- **Empty, no projects at all**: "You're not a member of any project yet." with a "New project" button (with
  `project.create`) ([Empty, error and loading](../../components/empty-error-and-loading.md)).
- **Empty, search matches nothing**: "No projects match your search." with Clear search.
- **Error**: "Couldn't load projects" with Retry, inside the box.

## Phone and tablet
- **≤ 860px**:
  - The table stacks. The name spans the row; Status and Open issues sit beside it. Workspace, Active milestone,
    Members, Manager and Modified are hidden.
  - The row menu stays on each row.
  - Tabs scroll horizontally when they don't fit.
  - The pager moves under the list.
- **≤ 600px**: "New project" keeps its label in the page head, with a ⋮ menu beside it that holds Export. The search is
  one row (EzSearch `@narrow`). The workspace filter moves into the list row (select-all, filter, pager) as one
  "All workspaces ▾" dropdown with the active workspace checked (the relate field when there are many workspaces).
  Bulk actions stay icon-only. The selection bar becomes a fixed bottom bar while
  rows are selected. Taps are 44px.

## Edge cases
- **Long project names**: cut off at two lines with the full name in a tooltip. The short code never wraps.
- **Many members**: three avatars and "+N".
- **No workspace or no active milestone**: an em dash, muted.
- **Large open-issue counts**: thousands separators.
- **Deleting the tracked project**: clear `trackedProject` and return to this list.
- **Permissions**: users without `project.read` see the access-denied page. Bulk actions follow their ACLs as
  today.

## Change from today
- The content header and breadcrumb leave the page. The breadcrumb is in the shell header; the title moves to the
  page head with "New project" (today there is no create button on this page; creation is through the header New
  menu).
- The legacy list toolbar (checkbox toggle, `btn-group` of icon buttons, `pull-right` pager) becomes
  `AppUi::ListToolbar` + `AppUi::Pager` + `AppUi::DataTable`.
- The workspace filter row moves into the Filter menu.
- **Built (aprom-5157)**: page head with "New project", `AppUi::Box` + `AppUi::ListToolbar` (EzSearch, selection bar with delete, mass update and export, `AppUi::Pager`) + `AppUi::DataTable` with `AppUi::UserChip` and `AppUi::StatusLabel`. The workspace filter stays as a row under the toolbar (not yet in a Filter menu); tabs, the row menu and typed-name delete remain in New.
- **Gap**: the canvas draws no saved searches, select all, bulk delete, mass update or export. All exist today
  and stay, in the selection bar and the EzSearch.

## New (needs its own issue)
- **Tabs with counts** (All, Managed by me, Active): not in the app today. Count queries per tab.
- **Single-project delete from a row menu with typed-name confirmation**: today delete is bulk only. The action is
  the same API; the confirm dialog is new.
- **Project tile colour**: derived from the short code, as in [Header and navigation](../shell/shell.md).
