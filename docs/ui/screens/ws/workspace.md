# Workspace

> **Phase 4 spec, in force.** Canvas artboard `Workspace`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.workspace.index` (`/app/workspace/:shortcode`) and `app.workspace.settings.projects` / `.environment` / `.agents` / `.delete` (`/app/workspace/:shortcode/settings/…`), from `app/router.js`; proposed `app.workspace.settings.integrations` ([Integrations](integrations.md)). `app.workspace.settings.index` redirects to `.projects`; `app.workspaces.edit` redirects to `app.workspace.settings`. |
| Today | `app/templates/app/workspace/index.hbs` (overview), `app/templates/app/workspace/settings.hbs` (tabs) with `settings/projects.hbs`, `settings/environment.hbs`, `settings/agents.hbs`, `settings/delete.hbs`; components `Workspace::DetailsForm`, `Workspace::AddProjectDialog`, `Workspace::InviteMemberDialog`, `Workspace::MoveProjectOutDialog`, `Workspace::RemoveMemberDialog` |
| Page pattern | detail with tabs |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/workspace-desktop.png) | ![Phone](img/workspace-phone.png) |

The earlier prototype is in `docs/ui/prototypes/workspaces/`.

## Purpose
Run one workspace: see its projects, cross-project blockers, activity, members and milestones; manage projects, members, the environment, agents and the workspace itself.

## Regions
1. **Page head**: workspace name as `h1`, a muted meta line "Workspace · <short code> · <manager> · projects · members · cross-project links · blocking", a back link to Workspaces. Breadcrumb Workspaces / <name>.
2. **Tabs** ([Tabs and breadcrumb](../../components/tabs-and-breadcrumb.md) → `AppUi::Tabs`) in a card: Overview · Projects and members · Environment · Agents · Integrations · Settings (Integrations only for workspace admins, see [Integrations](integrations.md)). Each tab is a route (see *Data*), not an in-page pane, so URLs and the back button work.
3. **Overview** (`app.workspace.index`), two columns:
   - left: **Projects** ([Box](../../components/box.md) primary, no padding; count; **Add project** button) with a [Data table](../../components/data-table.md) → `AppUi::DataTable`: Project (badge + name link), Open, Closed, row menu (Move out); **Blocking across projects** (danger variant): rows "<issue> blocks <issue> <subject>"; **Activity**: `AppUi::Timeline` ([Key–value list, timeline](../../components/key-value-list-timeline-accordion-milestone.md)) with Load more;
   - right: **Members** (warning; count; **Invite**): `AppUi::UserChip` rows ([Avatar and user chip](../../components/avatar-and-user-chip.md)) with remove (×); **Milestones** (success): `AppUi::MilestoneOverview` per open milestone, with a pager.
4. **Projects and members** (`app.workspace.settings.projects`): today's two tables (projects with joined, open issues, runs in progress, Move out; members with type, projects-of-total, open issues, Remove) and the sharing callout. The canvas reuses the overview layout here; use today's fuller tables, restyled.
5. **Environment** (`app.workspace.settings.environment`), box info: `.kv` list Runtime, Repository, Branch with an **Edit** button. Keep today's runtime picker (`FormFields::FieldRelate`) with Save / Unbind and the repositories table (Name, URL, Base branch, Project).
6. **Agents** (`app.workspace.settings.agents`), box warning: one row per agent (`AppUi::UserChip`, its role line) with an Enabled switch (`FormFields::FieldSwitch`). See gaps and New.
7. **Integrations** (`app.workspace.settings.integrations`, proposed): the workspace's connections with their health and the New connection flow, specified in [Integrations](integrations.md); one connection opens [Integration connection](integration-connection.md).
8. **Settings** (canvas tab): **Details** box (primary: Name required, Short code max 10, Manager `FormFields::FieldRelate` kind user; footer Save) = today's `Workspace::DetailsForm`; **Delete workspace** box (danger) with explanation and **Delete workspace** button = today's `settings/delete.hbs`.
9. **Overlays**: *Add project* (`Workspace::AddProjectDialog`), *Invite members* (`Workspace::InviteMemberDialog`: people and agents, role), *Move out* (`Workspace::MoveProjectOutDialog`, neutral confirm), *Remove member* (`Workspace::RemoveMemberDialog`, [Confirm dialog](../../components/confirm-dialog.md)), *Delete workspace* (confirm dialog that asks the user to type the workspace name).

## Data
- Workspace: by short code, as `routes/app/workspace/index.js` does; counters (`projectCount`, `memberCount`, `crossProjectLinkCount`, `crossProjectBlockingCount`, `runtimeOnline`, `runsInProgress`, `repositoryCount`, `agentCount`, `toolserverCount`, `skillCount`) come on the record.
- Projects, members, milestones and activity each load separately with their own limit and pager, as today (`hasNextProjects`, `loadMembers`, `loadMilestones`, `loadMoreActivities`). Never through `rels` on the workspace.
- Tab routing: Overview → `app.workspace.index`; Projects and members → `app.workspace.settings.projects`; Environment → `.environment`; Agents → `.agents`; Integrations → `.integrations` (new); Settings → `.delete` renamed in the UI, holding the details form and the delete box (the details form moves here from the projects tab's side column). Route names stay.
- No live updates today.

## Interactions
- Project name: `app.project.index`. Member name: `app.user.page`.
- Add project, Invite, Move out, Remove, Delete: the existing dialogs; each refreshes its box on success.
- Details Save: `save "workspaceCreate"`, as today.
- Delete workspace: today the button is disabled while the workspace has projects (`hasProjects`, `views.app.workspace.delete.hasProjects`). The canvas text says projects move out on delete; the app does not do that. Keep today's rule unless Gaia changes (see New).
- ACLs: `workspace.read`/`update`/`delete`, `project.update` (add/move), `membership.create`/`delete` (invite/remove).

## States
- Loaded: as above.
- Loading: `app/templates/app/workspace/index-loading.hbs` today; Phase 4 uses per-box skeletons.
- Empty boxes: "No projects yet." with Add project; "No members."; "No open milestones."; "No activity yet." (today's keys).
- Error: per box, `AppUi::EmptyState` with Retry (today's `projectsError`, `membersError`). Workspace not found: 404; load failure: 500.

## Phone and tablet
- ≤860px: one column; right-column boxes follow the left ones. Tabs scroll sideways.
- ≤600px: Projects table hides Closed; members rows keep the × with a 44px target; dialogs become bottom sheets.

## Edge cases
- Long workspace names wrap in the head and breadcrumb; the short code never wraps.
- Long issue subjects and repository URLs wrap anywhere.
- Many projects or members: boxes page; counts use separators.
- No runtime bound: Environment shows "No runtime" and the picker.

## Change from today
- The overview and the settings page become one tabbed page; Settings is no longer a separate header button.
- Overview Members gains Invite and remove (today it is read-only with a "Manage members" link to settings).
- Overview Projects: **gap**, today's columns Active milestone, Repository and Project manager are not on the canvas, which shows Open and Closed. Keep Active milestone and Manager; Closed is new (see New).
- **Gap:** the workspace details box on today's overview (manager avatar, description, project/member counts, cross-project link and blocking counts, environment status) is not on the canvas. Keep the description and manager in the page head meta line; the counts are shown by the tab boxes.
- **Gap:** today's overview Environment box (runtime, runs in progress, repositories, agents, tool servers, skills counts, with links) is not on the canvas overview. Keep it in the right column.
- **Gap:** the Agents tab today is a list of links with counts (Agents, Workflows, Tools, Skills → `app.agent.index`, `app.workflow.index`, `app.agent.tools`, `app.agent.skills`). Keep these links above the agent rows.
- Milestones: today `.info-box` tiles; becomes `AppUi::MilestoneOverview`.

## New (needs its own issue)
- **Blocking across projects** list (issue → issue with subject): today only the counts exist; the list needs an `issuelink` query across the workspace's projects.
- **Closed** issue count per project: the `project` model has `openIssueCount` only.
- Per-workspace agent rows with an Enabled switch: today agents aren't enabled per workspace.
- Deleting a workspace that still has projects (moving them out first): Gaia rejects it today.
- Typing the workspace name to confirm delete.
- **Stuck runs** tab (`app.workspace.runs`, after Agents): failed and overdue workflow runs of the workspace's projects, specified in [Workflow run](workflow-run.md#stuck-runs): aprom-5878.
- **Integrations** tab (`app.workspace.settings.integrations`, after Agents): the workspace's connections and the New connection flow, specified in [Integrations](integrations.md) and [Integration connection](integration-connection.md): aprom-5894 (the tab and connections table).
