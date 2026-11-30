# Workflows

> **Phase 4 spec, in force.** Canvas artboard `Workflows`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.workflow.index` (`/app/workflow`), from `app/router.js` |
| Today | `app/templates/app/workflow/index.hbs` (`AppUi::ListToolbar`, `EzSearch`, `AppUi::DataTable`, `AppUi::Pager`, `Agent::Badge`); columns in `controllers/app/workflow/index.js`; summaries from `utils/workflow/list-summary.js` |
| Page pattern | list |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/workflows-desktop.png) | ![Phone](img/workflows-phone.png) |

## Purpose
See the automations that run users and agents when something happens, how often they ran and how the last run ended; open or create one.

## Regions
1. **Page head**: title "Workflows", **New workflow** (primary, [Button](../../components/button.md)) linking to `app.workflow.create` (needs `workflow.create`). Breadcrumb Workflows. The canvas adds Workflows to the sidebar's Administration group ([Sidebar](../../components/sidebar.md)); today there is no sidebar entry.
2. **List box** ([Box](../../components/box.md) primary, no padding):
   - top: [List toolbar](../../components/list-toolbar-and-pager.md) → `AppUi::ListToolbar` with `EzSearch` ([Search and filters](../../components/search-and-filters.md));
   - body: [Data table](../../components/data-table.md) → `AppUi::DataTable`, columns Name (main, sortable, link), Trigger (label: entity · event), Scope (project codes or "All projects"), Actors (avatar stack, agents marked), Runs (count, 7 days), Last run; a row "more" [Dropdown](../../components/dropdown.md);
   - footer: `AppUi::Pager`.

## Data
- `store.query('workflow', { query, sort, order, limit: 20 })` (`routes/app/workflow/index.js`), then, for the page's ids, separate queries for `workflownode` and `workflowrun` (sorted by date, DESC), then the referenced `agent` and `project` records. Keep this; it avoids hasMany `rels`.
- Query, sort and page in the URL (`UrlState`).
- No live updates.

## Interactions
- Name click or row Edit: `app.workflow.page`.
- Row menu: Edit, Activate, Deactivate, Delete (confirm dialog). Keep the selection column with today's bulk Delete, Activate, Deactivate and Export.
- Sort by name, as today.

## States
- Loaded: as above.
- Loading: table skeleton rows.
- Empty (none yet): `AppUi::EmptyState` "No workflows yet", "Workflows run agents when something happens, like an issue being assigned.", button **New workflow**.
- Empty search: "No workflows match." with Clear search.
- Error: empty state with Retry.

## Phone and tablet
- ≤600px: rows stack into cards (name + status + menu, then trigger and last run). Scope, Actors and Runs hide. New workflow goes full width.

## Edge cases
- Long names and descriptions wrap anywhere.
- Workflow without a trigger: "No trigger" in italics, as today.
- Never run: "Never" in Last run.
- Many actors: avatar stack shows three and "+N".

## Change from today
Built on the Phase 4 components (`AppUi::PageHead`, `AppUi::Box`, `AppUi::Tag`, `AppUi::Avatar`):
- New workflow moved from the toolbar to the page head; the Edit pencil moved into the row menu (Edit, Activate or Deactivate, Delete).
- The Name cell keeps the status tag (Draft / Active / Disabled) and the description under the name (the **gap** the canvas dropped).
- Last run shows the last run's status tag and the relative time.
- Actors: agents show their avatar, the label and the agent badge; at most three, then "+N". Placeholder actors stay text.
- Bulk selection and the bulk Delete, Activate, Deactivate and Export stay (the second **gap**).
- Legacy classes dropped from the template: `content-header`, `content`, `row`, `col-md-12`, `box box-primary`, `list-view`, `box-body`, `btn btn-default`, `label label-*`. Each is still used by other templates, so none loses its last use; `.workflow-description` (rule in `base/_typography.scss`) now has no use and can go with the cleanup issue (aprom-5173).
- The workflow list rules in `pages/agent-workflow/workflows.scss` had no `!important`; they are now BEM on tokens.

## New (needs its own issue)
- A sidebar entry for Workflows.
