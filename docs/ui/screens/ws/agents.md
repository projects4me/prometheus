# Agents

> **Phase 4 spec, in force.** Canvas artboard `Agents`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.agent.index` (`/app/agent`), from `app/router.js` |
| Today | `app/templates/app/agent/index.hbs` (`AppUi::ListToolbar`, `EzSearch`, `AppUi::DataTable`, `AppUi::Pager`); columns in `controllers/app/agent/index.js` |
| Page pattern | list |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/agents-desktop.png) | ![Phone](img/agents-phone.png) |

## Purpose
See every agent, who sponsors it, what models and projects it has, when it last worked; open or create one.

## Regions
1. **Page head**: title "Agents" and **New agent** (primary, [Button](../../components/button.md)) linking to `app.agent.create` (needs `agent.create`). Breadcrumb Agents. The canvas puts Agents in the sidebar's Administration group ([Sidebar](../../components/sidebar.md)); today it has no sidebar entry and is reached from the workspace's Agents tab.
2. **List box** ([Box](../../components/box.md) primary, no padding):
   - top: [List toolbar](../../components/list-toolbar-and-pager.md) → `AppUi::ListToolbar` with `EzSearch` ([Search and filters](../../components/search-and-filters.md)) and a segmented control All · Mine ([Button group and segmented control](../../components/button-group-and-segmented-control.md));
   - body: [Data table](../../components/data-table.md) → `AppUi::DataTable`, columns Agent (main, sortable: avatar + name link), Sponsor (`AppUi::UserChip`, or "Autonomous" in italics when none), Models, Projects, Grants, Last active; a row "more" [Dropdown](../../components/dropdown.md);
   - footer: `AppUi::Pager`.

## Data
- `store.query('agent', { query, rels: 'user,sponsor', sort, order, limit: 20 })` (`routes/app/agent/index.js`), then memberships for the page's agents in one separate query (`membership` with `rels: 'project'`), as today.
- Saved searches load as today.
- Mine: adds `(Agent.sponsorId : <current user id>)` to the query.
- Query, sort, page and the Mine filter go in the URL (`UrlState`).
- No live updates.

## Interactions
- Agent name: `app.agent.page`. Sponsor: `app.user.page`.
- Row menu: Edit (`app.agent.edit`, needs `agent.update`), Activate / Deactivate, Delete (needs `agent.delete`, confirm dialog).
- Keep row selection with today's bulk actions (Delete, Activate, Deactivate, Export) in the toolbar; see gaps.

## States
- Loaded: as above.
- Loading: table skeleton rows.
- Empty (no agents): `AppUi::EmptyState` "No agents yet", "Agents work on issues for you. Create one and give it a sponsor.", button **New agent**.
- Empty search: "No agents match." with Clear search.
- Error: empty state with Retry.

## Phone and tablet
- ≤600px: rows stack into cards (agent + menu, then grants label and last active). Sponsor, Models and Projects hide. New agent goes full width under the title.

## Edge cases
- Long agent names and purposes wrap anywhere.
- An agent in many projects: show the first two project labels and "+N".
- Disabled agents: keep the status label so they can't be mistaken for active ones.

## Change from today
- Edit pencil button per row moves into the row menu, with Activate / Deactivate and Delete. Built on `AppUi::PageHead`; **New agent** is in the page head; the status label is an `AppUi::Tag`, projects show the first two and "+N".
- **Gap:** today each Agent cell shows the Active/Disabled label and the agent's purpose under the name; the canvas shows only the chip. Keep both.
- **Gap:** today's selection column with bulk Delete, Activate, Deactivate and Export is not on the canvas. Keep it.
- Projects: today grey labels per project; restyle as [Tags](../../components/status-tags-labels-and-priority.md).

## New (needs its own issue)
- Grants column content: today it is a placeholder "—"; the canvas shows a level label (Write, Plan, Orchestrate). The meaning of "grant level" isn't defined in the app or Gaia.
- All · Mine filter (UI only; `sponsorId` exists).
- A sidebar entry for Agents.
