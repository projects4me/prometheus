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
1. **Page head**: workflow name as `h1`, back link to Workflows; on the right the status label with its menu, the version switcher, **Save draft** and **Publish** (primary). Breadcrumb Workflows / <name>. See [Publish and versions](#publish-and-versions).
2. **Steps palette** (left, 220px; [Box](../../components/box.md)): one button per step kind, grouped by category. Wraps `Workflow::NodePalette`. Click adds the step; drag drops it on the canvas.
3. **Canvas** (centre, box without padding): dotted background; one node card per step (icon, kind, one-line summary that truncates with the full text in a tooltip, a "more" menu) joined by edges. The selected node has the accent border. Wraps `Workflow::FlowCanvas` / `Workflow::CanvasNode`.
4. **Right column**:
   - **Step: <kind>** (primary): the selected step's form (`Workflow::PropertiesBox` → `Workflow::StepForm`): Name (required), then the kind's fields from `node-config.js` (for `run_agent`: Agent, Prompt, Session, Model, Max turns, Claim timeout, Timeout), Outputs/cases, Apply and Remove.
   - **Test run** (info): sample record picker (an issue, or a milestone for milestone triggers) and **Run test**. Wraps `Workflow::TestRunBox`.
   - **Recent runs**: last three runs as rows (status label, run number, record, age) linking to the run, footer "View all runs". Replaces opening `Workflow::RunsBox` from a header button.
5. Name, Status and Scope fields: today in `Workflow::HeaderBox` (Name `FieldText`, Status `FieldRelate`, Scope `FieldRelateMulti` "every project"). The canvas has no place for Name and Scope; see gaps. With publish (below) the Status field leaves the box: status changes only through Publish and the status label's menu. The box gains the [workflow settings](#workflow-settings).

## Data
- `routes/app/workflow/page.js`: `store.findRecord('workflow', id, { reload: true })`, the graph (`workflownode`, `workflowedge` into `utils/workflow/graph`), projects (limit -1) and the workflow catalog (`workflowCatalog.load()`: agents, payload fields). Create builds a new `workflow` (status Draft) and an empty graph.
- Runs: today loaded on demand when the user opens Runs. Recent runs needs `store.query('workflowrun', { query: '(Workflowrun.workflowId : <id>)', sort: 'Workflowrun.dateCreated', order: 'DESC', limit: 3 })` on page load.
- Test run: creates a `workflowrun` with `test: true`; its response carries the steps and path (`trace`), drawn on the canvas.
- No live updates today.

## Interactions
- Add step: click or drag from the palette; disabled while the graph is locked (`isGraphLocked`).
- Select a node: its form shows on the right; Apply writes it to the graph; Remove deletes the node and its edges.
- Connect: drag from an output port to a node; remove an edge from its menu. Zoom in / out / fit, as `Workflow::FlowCanvas` does today.
- Save draft / Publish: today one **Save** button plus a Status select (Draft · Active · Disabled). The target is in [Publish and versions](#publish-and-versions): Save draft saves the workflow, then the graph, and never changes the status; Publish creates a `workflowversion`.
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
- ≤600px: head buttons, the status label and the version switcher wrap under the title; editing the graph on a phone is view-and-light-edit only (select, edit step fields, run test); dragging edges needs a larger screen.

## Edge cases
- Long names and step summaries truncate on the node with a tooltip; long names wrap in the head.
- Branching: conditions and actors have several outputs (`filter`: pass/fail; `run_agent`: done, needs_input, blocked, failed, limit). The canvas draws a straight chain; the editor must keep ports and branches.
- Large graphs: the canvas pans and zooms; nodes keep their saved positions.
- Publish, version view, timer steps, the ask-user deadline and the settings have their own edge cases in the sections below.

## Publish and versions
BPM slice A. Gaia contract: `Workflowversion` (agaia-5694), editing while active (agaia-5696). Built in aprom-5702.

A workflow has one **draft** (its `workflownode` / `workflowedge` records, edited as today) and the **versions** published from it. A version is an immutable `workflowversion` record: `workflowId`, `number`, `graph` (JSON snapshot `{ nodes: [{ id, category, kind, name, config, positionX, positionY }], edges: [{ id, fromNodeId, fromPort, toNodeId }] }`, config as objects, ids are the draft's ids), `graphHash`, `publishedBy`, `publishedAt`. `Workflow.version` is the active (latest published) number and is read-only. Runs keep the version they started on; editing the draft never changes a running workflow until the next publish.

### Head
| Element | Component | Content |
|---|---|---|
| Status label | `AppUi::StatusLabel` inside an `AppUi::Dropdown` trigger ([Status, tags, labels](../../components/status-tags-labels-and-priority.md), [Dropdown](../../components/dropdown.md)) | "Draft" (never published, `version` 0), "Version N active" (status Active), "Version N disabled" (status Disabled) |
| Unpublished changes | `AppUi::Tag` next to the label | "Unpublished changes", shown when the workflow has a version and the draft differs from the latest version's snapshot. Hidden for a never-published workflow (everything is unpublished) |
| Version switcher | `AppUi::Dropdown` (ghost button "Draft ▾" / "Version N ▾") | see Version switcher |
| Save draft | `AppUi::Button` secondary | saves the workflow fields, then the graph; status unchanged |
| Publish | `AppUi::Button` primary | see Publish |

Status label menu (a ghost caret on the label opens it):
- Active → **Disable**. Confirms with `AppUi::Modal` ([Confirm dialog](../../components/confirm-dialog.md), not `@tone=danger`, nothing is deleted): "Disable <name>? New events won't start runs. Runs already going finish on their version." Saves `status = Disabled`.
- Disabled, draft unchanged since version N → **Activate version N**: saves `status = Active`; Gaia re-activates the latest version.
- Disabled with unpublished changes → no Activate item; the menu says "Publish to activate the changes" (a PATCH to Active would publish them, so the editor sends it only through Publish).
- Draft (never published) → no menu (caret hidden).
- Each item needs `workflow.update`; without it the caret is hidden.

### Unpublished changes
Gaia has no flag (agaia-5696 leaves it to Prometheus). The editor compares the draft with the latest version's `graph`:
- Build the draft snapshot from the saved graph in the snapshot shape above (same fields, config decoded), sort nodes and edges by id, and deep-compare with the version's graph sorted the same way. Do not reproduce `graphHash`.
- Node positions are part of the snapshot, so moving a node counts as a change (it does for Gaia's hash too).
- Only saved state is compared: unsaved edits already show through `graph.hasUnsavedChanges`. After Save draft the comparison runs again.
- Workflow fields (name, scope, [settings](#workflow-settings)) are not in the snapshot: changing them never shows "Unpublished changes".

### Publish
1. Enabled when the user has `workflow.update` and the draft has unpublished changes or the workflow has no version. Otherwise disabled with the tooltip "No changes since version N".
2. Click: if the workflow or graph has unsaved changes, save them first (as Save draft); a save error stops here.
3. `store.createRecord('workflowversion', { workflowId }).save()` (`POST /workflowversion`). Gaia validates the graph (`WorkflowGraph::errors`), writes version N + 1 and sets the workflow Active in one transaction.
4. Success: reload the workflow (`version`, `status`) and the version list; toast "Version N published"; the label shows "Version N active"; the Unpublished changes tag goes.
5. The button shows its loading state while 2–4 run; a second click is ignored.

### Version switcher
- Loads with the page: `store.query('workflowversion', { query: '(Workflowversion.workflowId : <id>)', sort: 'Workflowversion.number', order: 'DESC', limit: -1 })`.
- Menu: "Draft" (checked while editing) first, then one item per version, newest first: "Version N", with the publisher and age muted ("<user> · 2 days ago"), and an `AppUi::Tag` "Active" on the active one (none when Disabled).
- Picking a version opens it **read-only** and sets the route's `version` query param (`/app/workflow/:id?version=N`), so a run page can link to the version it ran on. Picking "Draft" clears it.
- Never-published workflow: the switcher is hidden.

### Read-only version view
- The canvas draws the version's `graph` (built into `utils/workflow/graph` from the JSON, no store records); nodes keep their positions. Zoom, pan and selecting a node still work.
- An `AppUi::Banner` ([Banner](../../components/banner.md), `kind` info, not dismissible): "Viewing version N, published <date> by <user>. It can't be edited." with the action **Back to draft**. The design system uses the banner for read-only conditions.
- Palette buttons disabled (the locked look); no drag, connect, edge removal or node menu.
- The selected step's form shows its values with every field disabled; Apply and Remove are hidden.
- Save draft and Publish are hidden; the status label and its menu stay.
- Test run is disabled with the tooltip "Test runs use the draft": Gaia's test run runs the draft graph.
- The draft's unsaved edits stay in memory while a version is open; Back to draft shows them again. Leaving the page still asks first when they exist.

### States and edge cases
| Case | Behaviour |
|---|---|
| Publish with nothing changed | Prevented by the disabled button. If Gaia still refuses (422 "No changes since version N", e.g. another tab published), show its message in an error toast and reload the version list |
| Publish validation errors (422 with graph errors) | An `AppUi::Callout` (danger, [Callout](../../components/callout-and-alert.md)) above the canvas: "Version not published. Fix these steps:" with one line per message; nodes named by an error take the has-errors state ([Workflow canvas](../../components/workflow-canvas.md)) with the messages in the error-icon tooltip. The draft is saved; status unchanged. The callout goes on the next successful publish or when the user closes it |
| Two publishes race | Gaia's unique (workflowId, number) refuses the second; same handling as "nothing changed" |
| Publish without `workflow.update` | Publish, Save draft and the status menu are hidden; the version switcher works (versions need `workflow.get`) |
| `?version=N` that doesn't exist | Open the draft and show a warning toast "Version N not found" |
| Version list fails to load | Switcher disabled with the tooltip "Couldn't load versions"; the Unpublished changes tag is hidden (unknown) |
| Old workflow made Active before versions | Gaia backfills version N from its graph at worker start, so it shows "Version N active" like any other |
| Phone | The switcher and status label wrap under the title with the buttons; the banner sits at the bottom (Banner rule) |

## Timer steps
BPM slice A. Gaia contract: timer nodes (agaia-5697). Built in aprom-5704.

The "Wait" step under "New" becomes a **Timer** category with two kinds. Category icon `clock-o`; node top rule `--p4m-color-info`.

| Kind | Palette label | Fields (`node-config.js`) | Ports | Summary on the node |
|---|---|---|---|---|
| `delay` | Delay | **Duration** (`duration`, required) | `done` | "Wait 15 minutes" (from the duration) |
| `wait_until` | Wait until | **Until** (`until`, required) | `done` | "Until {issue.endDate}" (the raw value; truncates with tooltip) |

- **Duration** is a `FormFields::FieldText` holding an ISO-8601 duration, as Gaia stores it (`PT15M`, `PT2H`, `P2D`, `P1DT12H`). `@info`: "How long to wait, as an ISO-8601 duration: PT15M is 15 minutes, PT2H two hours, P2D two days. At most 365 days." The editor checks the format on blur (error "Use a duration such as PT15M or P2D"); Gaia enforces the maximum and its message shows on Apply or Publish. A friendlier masked "1h 30m" input is the masked-input follow-up ([Masked input](../../components/masked-input.md)), not this slice.
- **Until** is a `FormFields::FieldText` (field type `text`, so expressions such as `{issue.endDate}` work as in other steps). `@info`: "A date, or an expression that gives one such as {issue.endDate}. Read as UTC. A date already past continues at once."
- The palette lists Timer after Actors and before Actions; click and drag add the step as for the others.
- Edge cases: an empty field is the usual required error; a `wait_until` expression that doesn't resolve fails the step at run time (shown on the run page, not in the editor); a run waiting on a timer is a waiting step in test-run traces like an actor step.

## Ask user deadline
BPM slice A. Gaia contract: ask_user deadline (agaia-5698). Built in aprom-5704.

- The `ask_user` form gains **Deadline** (`deadline`, optional) after Question: a `FormFields::FieldText` with an ISO-8601 duration, same format check and `@info` pattern as Delay: "How long the user has to reply, such as P2D. Empty waits until they reply. When set, the step gets a timeout output."
- Ports: `replied`, `reassigned`, and **`timeout` only while a deadline is set** (`portsOf` reads the node's config, as a switch does for its cases). Apply with a deadline adds the port at the bottom of the node; it starts unconnected, and Publish refuses it until it is connected (validation callout above).
- Clearing the deadline while the `timeout` port has an edge: Apply refuses with the field error "Remove the edge from timeout first", so no edge is dropped silently.
- Existing `ask_user` steps without a deadline keep their two ports and publish unchanged.

## Workflow settings
BPM slice A. Gaia contract: `Workflow.allowWorkflowTriggers`, `Workflow.selfTriggerLimit` (agaia-5699). Built in aprom-5705.

Two fields in the workflow details box (with Name and Scope), saved with **Save draft** like the other workflow fields:

| Field | Component | `@info` |
|---|---|---|
| Allow triggers from other workflows (`allowWorkflowTriggers`) | `FormFields::FieldSwitch` ([Date, checkbox, switch](../../components/date-checkbox-switch-upload-search.md)) | "Let changes made by other workflow runs start this workflow. Off: only people, agents and schedules start it." |
| Self-trigger limit (`selfTriggerLimit`) | `FormFields::FieldText @type="number"`, min 0, whole numbers | "How many times this workflow may start itself again within one chain of runs. 0 stops it from starting itself." |

- Self-trigger limit is disabled while the switch is off (a workflow starting itself is a trigger from a workflow), with the tooltip "Allow triggers from other workflows first"; its value is kept.
- New workflows: switch off, limit 0 (Gaia's create defaults). Existing workflows show what Gaia migrated (switch on).
- These are workflow fields, not part of a version: they take effect when saved, also on an Active workflow, and never mark the draft as having unpublished changes.
- Edge cases: a negative or non-whole limit is a field error ("Use 0 or more"); a value above Gaia's maximum shows Gaia's message on save; read-only for users without `workflow.update` (fields disabled, as Name and Scope).

## Change from today
- Header box becomes the page head; Save becomes Save draft + Publish; the Status select is replaced by the status label's menu (Disable / Activate) and Publish; Runs and Test run header buttons become the Test run and Recent runs boxes on the right.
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
- A "Skill" field on the agent task: not in `node-config.js` today.
- Recent runs loaded with the page (today on demand).
- BPM slice A, specified above, each with its issue:
  - Publish as a separate action from Save draft (today it is a status value), the Unpublished changes tag, Disable / Activate in the status menu, the version switcher and the read-only version view: aprom-5702.
  - The Timer category (Delay, Wait until; replaces the "Wait" step listed here before) and the ask-user deadline with its timeout port: aprom-5704.
  - Workflow settings (allow triggers from other workflows, self-trigger limit): aprom-5705.
- Out of slice A: a diff between versions, the run timeline, an "automation running" indicator, a masked duration input for the timer fields.
