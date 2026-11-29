# Workflows

> **Proposed (Phase 4), not yet in force.** Canvas artboard `Workflows`. Design rules: [design system](../../design-system.md).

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
- Edit pencil per row moves into the row menu; New workflow moves from the toolbar to the page head.
- **Gap:** the Name cell today shows the status label (Draft / Active / Disabled) and the description under the name; the canvas drops both. Keep them.
- Last run: today a relative date; the canvas shows the last run's **status** label. Show both: status label and relative time (the run record has `status` and `startedAt`).
- Actors: today text labels with an agent badge; becomes an avatar stack ([Avatar and user chip](../../components/avatar-and-user-chip.md)) with the badge kept for agents.
- **Gap:** bulk selection and actions are not on the canvas. Keep them.

## New (needs its own issue)
- A sidebar entry for Workflows.
