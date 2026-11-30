# Workflow editor

> **Phase 4 spec, in force.** Canvas artboard `Workflow`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.workflow.page` (`/app/workflow/:workflow_id`) and `app.workflow.create` (`/app/workflow/create`, same template), from `app/router.js` |
| Today | `app/templates/app/workflow/page.hbs` (+ `Workflow::HeaderBox`, `Workflow::NodePalette`, `Workflow::FlowCanvas`, `Workflow::CanvasNode`, `Workflow::PropertiesBox`, `Workflow::StepForm`, `Workflow::ConfigField`, `Workflow::ActorPicker`, `Workflow::CaseList`, `Workflow::ConditionList`, `Workflow::RunsBox`, `Workflow::TestRunBox`, `Workflow::RunStepsBox`); node kinds in `utils/workflow/node-catalog.js`, fields in `utils/workflow/node-config.js` |
| Page pattern | plain three-column editor (palette · canvas · properties) |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/workflow-desktop.png) | ![Phone](img/workflow-phone.png) |

## Purpose
Build a workflow as a graph of steps (trigger, conditions, actors, actions), set each step, test it on a sample record, publish it and see its recent runs.

## Regions
1. **Page head**: workflow name as `h1` (version shown small, as today), back link to Workflows; on the right the status label ([Status, tags, labels](../../components/status-tags-labels-and-priority.md)), **Save draft** and **Publish** (primary). Breadcrumb Workflows / <name>.
2. **Steps palette** (left, 220px; [Box](../../components/box.md)): one button per step kind, grouped by category. Wraps `Workflow::NodePalette`. Click adds the step; drag drops it on the canvas.
3. **Canvas** (centre, box without padding): dotted background; one node card per step (icon, kind, one-line summary that truncates with the full text in a tooltip, a "more" menu) joined by edges. The selected node has the accent border. Wraps `Workflow::FlowCanvas` / `Workflow::CanvasNode`.
4. **Right column**:
   - **Step: <kind>** (primary): the selected step's form (`Workflow::PropertiesBox` → `Workflow::StepForm`): Name (required), then the kind's fields from `node-config.js` (for `run_agent`: Agent, Prompt, Session, Model, Max turns, Claim timeout, Timeout), Outputs/cases, Apply and Remove.
   - **Test run** (info): sample record picker (an issue, or a milestone for milestone triggers) and **Run test**. Wraps `Workflow::TestRunBox`.
   - **Recent runs**: last three runs as rows (status label, run number, record, age) linking to the run, footer "View all runs". Replaces opening `Workflow::RunsBox` from a header button.
5. Name, Status and Scope fields: today in `Workflow::HeaderBox` (Name `FieldText`, Status `FieldRelate`, Scope `FieldRelateMulti` "every project"). The canvas has no place for Name and Scope; see gaps.

## Data
- `routes/app/workflow/page.js`: `store.findRecord('workflow', id, { reload: true })`, the graph (`workflownode`, `workflowedge` into `utils/workflow/graph`), projects (limit -1) and the workflow catalog (`workflowCatalog.load()`: agents, payload fields). Create builds a new `workflow` (status Draft) and an empty graph.
- Runs: today loaded on demand when the user opens Runs. Recent runs needs `store.query('workflowrun', { query: '(Workflowrun.workflowId : <id>)', sort: 'Workflowrun.dateCreated', order: 'DESC', limit: 3 })` on page load.
- Test run: creates a `workflowrun` with `test: true`; its response carries the steps and path (`trace`), drawn on the canvas.
- No live updates today.

## Interactions
- Add step: click or drag from the palette; disabled while the graph is locked (`isGraphLocked`).
- Select a node: its form shows on the right; Apply writes it to the graph; Remove deletes the node and its edges.
- Connect: drag from an output port to a node; remove an edge from its menu. Zoom in / out / fit, as `Workflow::FlowCanvas` does today.
- Save draft / Publish: today one **Save** button plus a Status select (Draft · Active · Disabled). Map Save draft = save with status Draft, Publish = save with status Active. Disable stays reachable from the status label's menu. Save first saves the workflow, then the graph.
- Test run: disabled until the workflow and graph are saved (today's `saveFirst` / `saveGraphFirst` tooltips). Results show on the canvas trace and in the run view.
- Recent run row: opens the run (see [Workflow run](workflow-run.md)).
- Leaving with unsaved graph changes (`graph.hasUnsavedChanges`) asks first.
- ACLs: `workflow.read`, `workflow.create` / `workflow.update` on save.

## States
- Loaded: as above.
- New workflow: empty canvas with `AppUi::EmptyState` "Drag a trigger here to start."; Recent runs and Test run disabled with "Save first".
- No node selected: properties box shows "Select a step to edit it." (today's `properties.empty`).
- Locked graph (e.g. while running a test): palette and canvas disabled with the locked hint.
- Loading: canvas skeleton; error: empty state with Retry; not found: 404.

## Phone and tablet
- ≤1180px: the palette hides; Add step moves into a button above the canvas that opens the palette as a [Dropdown](../../components/dropdown.md).
- ≤860px: one column; canvas first (scrolls both ways inside its box), then the step form, Test run, Recent runs.
- ≤600px: head buttons wrap under the title; editing the graph on a phone is view-and-light-edit only (select, edit step fields, run test); dragging edges needs a larger screen.

## Edge cases
- Long names and step summaries truncate on the node with a tooltip; long names wrap in the head.
- Branching: conditions and actors have several outputs (`filter`: pass/fail; `run_agent`: done, needs_input, blocked, failed, limit). The canvas draws a straight chain; the editor must keep ports and branches.
- Large graphs: the canvas pans and zooms; nodes keep their saved positions.

## Change from today
- Header box becomes the page head; Save becomes Save draft + Publish; Runs and Test run header buttons become the Test run and Recent runs boxes on the right.
- **Gap:** the Name field and the Scope (projects) field from `Workflow::HeaderBox` have no place on the canvas. Keep them: Name inline-editable in the head (`AppUi::InlineEditable`), Scope as a field at the top of the right column (or in a "Workflow" box shown when no step is selected).
- **Gap:** the palette today lists the real kinds by category: Triggers (issue created/modified/assignee changed/status changed, comment added, wiki created/modified, time logged, milestone completed, schedule), Conditions (filter, switch), Actors (run agent, ask user), Actions (assign, set field, set status, add comment, create issue, create wiki, notify, call tool, end). The canvas shows six generic items. Keep today's catalog.
- **Gap:** the canvas draws one linear chain without ports; today's canvas has output ports, free node positions, edge removal and zoom controls. Keep them.
- The runs list and the selected run's steps no longer open under the editor; they move to the run page.

### Built (aprom-5171)
The editor is on `AppUi::PageHead`, `AppUi::Box`, `AppUi::Button`, `AppUi::Tag` and `AppUi::EmptyState`; every `Workflow::*` part is BEM on tokens ([workflow canvas](../../components/workflow-canvas.md)).
- Title, version, back link and the buttons (Runs, Test run, Save) are in the page head. Name, Status and Scope stay as fields in a "details" box under it (the **gaps**; inline-editing the name and a Save draft / Publish split are not built).
- The real node catalog, ports, branches, edge removal and zoom are kept as they were.
- Runs and Test run still open as boxes under the editor (the recent-runs box and the run page are in "New").
- Below 1180px the palette takes its own row above the canvas instead of a dropdown.
- Legacy classes dropped from the editor templates: `box box-*`, `box-header with-border`, `box-title`, `box-tools pull-right`, `box-body no-padding`, `btn btn-*`, `btn-box-tool`, `nav nav-stacked`, `list-unstyled`, `table table-hover`, `label label-default`, `text-muted`, `text-red`, `row`, `col-md-*`. Each is still used by other templates, so none loses its last use.
- The editor rules had no `!important`. The `.workflow-editor` nesting is gone: the rules are BEM blocks (`workflow-node`, `workflow-edge`, `workflow-palette` and the others) and state classes are modifiers (`workflow-node--selected`; the old bare `.selected`, `.ran`, `.has-errors`, `.connecting` are gone).

## New (needs its own issue)
- A "Wait" step and a "Skill" field on the agent task: not in `node-catalog.js` / `node-config.js` today.
- Recent runs loaded with the page (today on demand).
- Publish as a separate action from Save draft (today it is a status value).
