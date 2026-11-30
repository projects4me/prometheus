# Migration: today → Phase 4

> **The Phase 4 working list, not a rule.** Input for planning and building Phase 4 (the Nestor idea). It was
> written against `dev` on 29 Nov 2026 (aprom-5106) and its file paths were refreshed in the switch-over
> (aprom-5109). The rules are in [design-system.md](design-system.md) and [scss-architecture.md](scss-architecture.md);
> this file is deleted in step 8.

How to read this file: §1 is the build order. §2 lists every component and what Phase 4 does to it. §3 is the
list that matters most for planning: **gaps** (features today's app has that the canvas doesn't draw; they stay,
by rule 5) and **new** items (not in the app; each needs its own issue, and some need Gaia or Hermes). §4 lists
decisions for the reviewer. §5 lists what still has no component doc.

## 1. Build order

Each step lists what it needs. Issues in the same step can run in parallel only if they don't edit the same files
(the Component Library batch showed what happens otherwise): give each component its own SCSS file and template,
and create shared index entries up front.

| Step | Issues | Depends on |
|---|---|---|
| 0 | **Switch-over** (done, aprom-5109): these docs moved into place | Phase 3b merged; D1–D9 answered |
| 1 | **Tokens v2**: semantic tokens, dark block, `color-scheme`, breakpoint variables, theme preference (D8, D9) | 0 |
| 2 | **Base**: type, focus ring, `overflow-wrap` for user content, reduced motion. **Icons**: the D3 set behind `AppUi::Icon` | 1 |
| 3 | **Shell**: header, project switcher, breadcrumb in the header, sidebar (+ new Navigation entries), drawer, page container, `PageHead`, route-derived page class | 2 |
| 4 | **Floating feedback**: `AppUi::Toast` (replacing Messenger behind the notifications service), `AppUi::Banner`, the timezone prompt | 2 |
| 5 | **Core components**, one issue each: Button + group/segmented; Box; Status/tag/label/priority; Avatar/user chip; Tabs + breadcrumb; Dropdown/menus + anchored popovers; Modal + confirm + sheet; Tooltip theme; Text/textarea/masked fields (format masks in `apply-mask`); Select/relate fields; Date/checkbox/switch/upload/search; Editor; Inline editable; Search and filters (EzSearch); Data table + list toolbar + pager (+ phone cards); Quick list; Empty/error/skeleton; Stat tile/progress/chart; KV/timeline/accordion/milestone overview; Comment; Tags editor | 1–2 (shell for the ones that sit in it) |
| 6 | **New components**: `AppUi::SplitView`; `Issue::QuickView` (moving the gantt's details panel onto it) | 5 (Modal, Select, fields, Inline editable, Comment) |
| 7 | **Screens**, one issue per screen or close group, in this order: Issue list → Task board → Gantt (quick view first users) → Issue detail / create / edit → Project overview, Projects, Dashboard → Threads, Ideas, Docs (split view) → Users, Roles, Settings → Agents, Workflows, Workspaces → Sign in, Reset password, Not found, Access denied → Calendar (a new screen, see §3) | 3–6 |
| 8 | **Retire `legacy/`**: replace the remaining `.row`/`.col-*` and compatibility classes, move every `compat-classes.mjs` entry to `error`, delete the folder and its layer; remove Font Awesome if D3 replaces it | 7 |

New features in §3 are separate issues that follow the screen they belong to; none blocks the restyle.

## 2. Components

The full list with options is in [`components/README.md`](components/README.md). Summary of the change per
component (✓ = the component exists on `dev`; **new** = it doesn't):

| Component | Today | Phase 4 |
|---|---|---|
| Tokens (colour, type/space/radius, layers/breakpoints) | `settings/tokens.scss` ✓ (v1 values) | New semantic tokens and dark values (design system §4) |
| `AppUi::Icon` ✓ | Font Awesome 4 | Set decided by D3 |
| `AppUi::Button` ✓, `.btn-group`, `.seg` | Legacy classes for groups | Restyle; `busy` state; segmented control as a component if used in 3+ places (R1) |
| `AppUi::Dropdown` ✓, `AppUi::DottedAddButton` ✓ | | ~~Restyle; anchored positioning~~: done (aprom-5133) |
| `FormFields::*` ✓ | Underline inputs, crimson labels | Bordered inputs (D6), info-icon help, reserved message line, format masks |
| `AppUi::Select` ✓ | power-select theme | Restyle (vendor layer) |
| `AppUi::Editor` ✓ | Toast UI | Restyle toolbar and viewer |
| `AppUi::InlineEditable` ✓ | | Restyle; hover affordance |
| `EzSearch` ✓, `EzSearchCompact` ✓, `SavedSearch::CompactBar` ✓ | | ~~Restyle; filter chips~~: done (aprom-5141) |
| `AppUi::Box` ✓ | 4px gradient bar | Bordered card with 2px variant line (D5) |
| `AppUi::StatusLabel` ✓, `AppUi::Tag` ✓, `AppUi::PriorityIcon` ✓, `.label`, `.badge` | Solid labels | Tinted pairs (D7) |
| `AppUi::Avatar` ✓, `AppUi::UserChip` ✓ | | Restyle; agent badge; stack +N |
| `.info-box`, `.progress`, `Charts::OpenClosedChart` ✓ | Legacy classes | Stat tile component (R1 check), chart restyle |
| `AppUi::Timeline` ✓, `AppUi::Accordion` ✓, `AppUi::MilestoneOverview` ✓, `.kv` | | Restyle |
| `AppUi::DataTable` ✓, `AppUi::ListToolbar` ✓, `AppUi::Pager` ✓ | | ~~Column roles, container query, phone cards~~: done (aprom-5142) |
| `QuickList` ✓ | | Restyle |
| `AppUi::Toast` **new** | Messenger "air" | New component behind the notifications service |
| `AppUi::Banner` **new** | Messenger prompt for timezone | New, floating |
| `.callout`, `.alert` | Legacy classes | Callout component or restyled classes |
| `AppUi::EmptyState` ✓, `AppUi::Loader` ✓, `AppUi::Skeleton::*` ✓ | | Restyle; error state with retry |
| `AppUi::Modal` ✓ | Native dialog, square | Sizes, danger tone, backdrop scroll, phone full screen |
| `AppUi::GanttChart::EditSheet` ✓ | | Restyle as the bottom sheet |
| `{{tooltip}}` ✓ | tippy theme `p4m` | Restyle theme |
| `AppLayouts::*` ✓, `AppUi::NavBar` ✓ | | Rebuilt shell |
| `AppUi::Tabs` ✓, `BreadCrumb` ✓ | | ~~Restyle; breadcrumb moves into the header~~: done (aprom-5143) |
| `AppUi::SplitView` **new** | | ~~New~~: done (aprom-5149); presets come with Ideas |
| `AppUi::TaskBoard::Milestones` ✓ (card) | | Card restyle, quick assign, quick view trigger |
| `Issue::QuickView` **new** | `AppUi::GanttChart::IssueDetailsPanel` ✓ | New shared panel; gantt moves onto it |
| `AppUi::GanttChart::GanttBar` ✓ | | Restyle; conflict marker |
| `ConversationUi::CommentItem` ✓ | | Restyle |
| `Tags::EditModal` ✓, `Tags::RenamePanel` ✓ | | Restyle |

## 3. Gaps and new items, per screen

**Gap** = today's app has it and the canvas doesn't draw it. Gaps are **kept** (rule 5): the screen spec says
where each one goes in the new layout. **New** = not in the app today; needs its own issue. "Contract" marks items
that need Gaia (or Hermes) changes.

### Shell, sign-in and errors

| Screen | Gaps (keep) | New |
|---|---|---|
| [Shell](screens/shell/shell.md) | Project group's Workspace item; Projects sub-actions; collapsed-sidebar hover expand (canvas uses tooltips: decide) | Dark mode and theme toggle; search across docs, threads and people (today: issues only; contract); Ctrl K; notifications All/Unread filter; sidebar counts; project tile colours; Overview, Calendar, Docs, Agents and Workflows entries in the Navigation metadata |
| [Sign in](screens/shell/sign-in.md) | Remember me; language select | — (the marketing column goes: a visual change) |
| [Reset password](screens/shell/reset-password.md) | The set-new-password step (`reset-password` route) has no artboard; the spec uses the same card | — |
| [Not found](screens/shell/not-found.md) | — | — |
| [Access denied](screens/shell/access-denied.md) | — (today's template is empty: the page renders blank) | "Ask for access" (no backend; hidden until one exists) |

### Dashboard and projects

| Screen | Gaps (keep) | New |
|---|---|---|
| [Dashboard](screens/home/dashboard.md) | Recent issues "In Progress" filter; no-projects welcome state | Stat tiles (a weekly capacity target doesn't exist); Created/Watching filters; Customize (the `dashboard.widgets` field exists, no UI) |
| [Projects](screens/home/projects.md) | Saved searches, select all, bulk delete, mass update, export | Tabs with counts; delete from a row menu with typed-name confirm |
| [New project](screens/home/project-create.md) | Description field | Rich text for Vision and Scope (optional) |
| [Project overview](screens/home/project-overview.md) | About box: Workspace, Description, Scope; milestone modal Type and Status, milestone editing and pager; reassign-issues on member removal; estimated-vs-spent milestone filter | Done-this-month tile; milestones Active/All filter; member roles (`membership` has no role field; contract) |

### Issues and planning

| Screen | Gaps (keep) | New |
|---|---|---|
| [Issue list](screens/issues/issue-list.md) | Start date column; Priority in bulk actions; per-row conversation button; priority tooltip | Saved views as tabs with counts and a Save view modal; group by status; column picker; bulk Assign; quick view with `?issue=`; editable estimate; comment counts without the hasMany (contract: a count field) |
| [Issue detail](screens/issues/issue-detail.md) | AI Plan button (`Issue::IssuePlanning`); inline assignee picker; edit/delete per estimate; file thumbnails | Delete and Copy link on the page; description edited in place; Estimated/Spent/Left totals; masked time input replacing `IntervalSelector`; children loaded with their own queries (today `rels` with `limit: -1`) |
| [New issue](screens/issues/issue-create.md) / [Edit issue](screens/issues/issue-edit.md) | — | Create and add another; error summary; fixed action bar on phones |
| [Form states](screens/issues/issue-form-states.md) | — | Pattern masks with messages; error summary with focus; reserved message line; form disabled while saving; server errors mapped to fields; no more "success" messages |
| [Task board](screens/issues/task-board.md) | Card Move button; parent reference, estimated/spent, time-left chip, type badge and file count on cards; New milestone; type colour | Assignee picker with search, Assign to me, Unassigned; collapsed lanes as strips; card counts without hasMany `rels` (today `issueRels` loads comments, files, spent, estimated) |
| [Gantt](screens/issues/gantt.md) | Hours scale; left grid Who/Start/End/Est/Planned start columns and resizer; link-type filter and Bar labels option; "Splits into" in legend and picker; other-project swatch; selection bar and footer hints | Zoom; "is blocked by" as a picker option (UI only); "Duplicates" relation (contract); Link issues toolbar button with the picker as a modal; conflict marker and picker warning; dependency-chain highlight |
| [Calendar](screens/issues/calendar.md) | — | **The whole screen**: `calendar.hbs` is an empty box today and the route builds events nothing renders; it also reads `params.project_id` while the route's param is `shortcode` (a bug to fix first) |

### Docs, threads and ideas

| Screen | Gaps (keep) | New |
|---|---|---|
| [Docs](screens/collab/docs.md) | File upload, preview and delete (canvas shows Download only); add-tag modal (moves into Page settings); a way to reach comments on phones (spec: bottom sheet) | Stage 1 (restyle on today's contracts): `AppUi::SplitView`, tree search. Stage 2 (new features, contract): live co-editing with presence, cursors and autosave (Hermes channel + Gaia storage); comments anchored to text; version history and restore; Share; slash menu with issue embed and issue list blocks; page titles with spaces and stable URLs; optional `/wiki` → `/docs` |
| [Threads](screens/collab/threads.md) | Thread type (Discussion/Vote) in New thread; Description and Link issue in Edit thread; group control and saved searches | Open/Closed status (no field on `conversationroom`; contract); written result for discussions; tags on create |
| [Ideas](screens/collab/ideas.md) | Summary fields (cost, created, updated, messages, versions); version tabs; plan milestone select, complexity, dependencies, priority; archived toggle; rename, archive, refresh | Split-view presets (the existing `?view=plan` becomes Review plan); plan-ready suggestion; Planner and Projects rows. Create moves from a page to a modal (the route stays and opens it) |

### People and settings

| Screen | Gaps (keep) | New |
|---|---|---|
| [Users](screens/admin/users.md) | Title under the name; bulk status switch | People/Agents filter |
| [Create user](screens/admin/user-create.md) | Profile picture upload | — (the canvas puts it inside the Settings frame, unlike today's route) |
| [User profile](screens/admin/user-detail.md) | Inline editing (canvas: an Edit button, but there is no user edit route); social links, date of birth, language, projects chart, time spent, collaboration | Online presence; role label; remove picture; hasMany lists moved off `rels` |
| [Roles](screens/admin/roles.md) | Role browser (`QuickList` with search, saved searches, sort/group, coverage %); record box (description, audit line, coverage facts); Fields tab; scope sections | Copy permissions from; Discard. **Decision**: the canvas's four-level grid (All/Project/Own/None) is an ACL contract change, see §4 |
| [Settings](screens/admin/settings.md) | Per-locale labels; status Value column and colour editing; service client status and enable/disable; request and token kind/state; email Cancel | New service client modal (clients come from enrollment today); issue type status; client created date |

### Workspaces, agents and workflows

| Screen | Gaps (keep) | New |
|---|---|---|
| [Workspaces](screens/ws/workspaces.md) | — | Member avatar stack; row menu; name as a link |
| [Workspace](screens/ws/workspace.md) | Overview details and environment boxes; project columns (milestone, repository, manager); Agents tab links | Cross-project blocking list; closed count; per-workspace agent enable switch; deleting a workspace that has projects |
| [Agents](screens/ws/agents.md) | Status label and purpose in the row; bulk actions | Grants content (a placeholder today); All/Mine filter; sidebar entry |
| [New agent](screens/ws/agent-create.md) | Email, Purpose, Active; escalation model | "Escalates to" a person (not in the data; contract). **Decision**: Sponsor required (canvas) or optional (today, "Autonomous") |
| [Agent detail](screens/ws/agent-detail.md) | Status dropdown; email and badge; tool permission rules; skill versions; credentials actions (issue, revoke, client id) | Escalates-to; member-of; run counts |
| [Workflows](screens/ws/workflows.md) | Status and description in the row; bulk actions | Sidebar entry |
| [Workflow editor](screens/ws/workflow.md) | Name and Scope fields; the real node catalog (about 23 kinds in 4 groups, drawn as 6); ports, branches and zoom (drawn as a straight chain) | Wait step; Skill field; separate Publish (today a status value); recent runs on load |
| [Workflow run](screens/ws/workflow-run.md) | — | **New route** `app.workflow.run` (runs show today as `RunsBox`/`RunStepsBox` in the editor); log text; Cancel/Re-run (no Gaia action; contract); live updates |

## 4. Decisions for the reviewer (answered)

D1–D9 are answered in the [design system §1](design-system.md#1-decisions-answered-by-the-reviewer-29-nov-2026).
The rest, answered 29 Nov 2026 (also in [design system §1a](design-system.md#1a-further-decisions-answered)):

1. **Roles permission model:** restyle now (today's values, a Fields tab); the four-level model is a separate idea.
2. **Roles browser:** keep the list in the split view's list pane.
3. **Collapsed sidebar:** tooltips (canvas).
4. **Docs lock rule:** the creator locks a page (today).
5. **Agent sponsor:** optional (today).
6. **Settings:** keep the sub-navigation and drop the in-page tab card.
7. **User profile editing:** inline (today).
8. **Screens reference shots:** keep today's as `docs/ui/screens/current/` until step 8, then drop them.

## 5. Components without a doc yet

Screens use these, but the canvas library has no card for them. Write their component page when their issue lands
(rule R6), or before, if the issue needs a decision:

- ~~`PageHead`~~: done, [components/page-head.md](components/page-head.md) (aprom-5118).
- ~~Settings sub-navigation~~: done, [components/settings-nav.md](components/settings-nav.md) (aprom-5162).
- ~~`AppUi::GanttChart::DependencyLayer`, `AppUi::GanttChart::LinkTypePicker`, `Issue::LinkIssueModal`~~: done (aprom-5153),
  [dependency-layer.md](components/dependency-layer.md), [link-type-picker.md](components/link-type-picker.md), [link-issue-modal.md](components/link-issue-modal.md).
- ~~`Issue::BlockedByLabel` / `Issue::BlockedByTag`, `IntervalSelector`~~: done (aprom-5154), [blocked-by-label.md](components/blocked-by-label.md), [interval-selector.md](components/interval-selector.md).
- ~~`AppUi::TaskBoard::MoveIssue`~~ (done, [components/task-board-move-issue.md](components/task-board-move-issue.md), aprom-5152)
  (specified inside the gantt, board and issue screen specs).
- ~~`AppUi::Language`~~: done, [components/language.md](components/language.md) (aprom-5166).
- ~~Workflow canvas: `Workflow::FlowCanvas`, `CanvasNode`, `NodePalette`~~: done, [components/workflow-canvas.md](components/workflow-canvas.md) (aprom-5171).
- A log / preformatted JSON viewer (workflow run).
- A calendar month grid and agenda list (none exists).
- `AppUi::Language`, and the feature components of ideas and threads (`Idea::*`, `Conversation::*`,
  `ConversationUi::*`).
