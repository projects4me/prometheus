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
   - **Test run** (info): sample record picker (an issue, or a milestone for milestone triggers) and **Run test**. Wraps `Workflow::DryRunBox` (the [Dry run](#dry-run) panel, built in aprom-5729; it replaced `Workflow::TestRunBox`).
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
- Branching: conditions and actors have several outputs (`filter`: pass/fail; `run_agent`: done, needs_input, blocked, failed, limit). The canvas draws a straight chain; the editor must keep ports and branches. Parallel branches, error ports and compensation paths: [Flow steps](#flow-steps-parallel-split-and-join), [Error paths](#error-paths).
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
2. Click: if the workflow or graph has unsaved changes, save them first (as Save draft); a save error stops here. The button shows its loading state meanwhile; a second click is ignored.
3. The **publish dialog** (`Workflow::PublishDialog`, an `AppUi::Modal` `lg`) opens and creates a `capacityestimate` (`POST /capacityestimate { workflowId, workflowVersionId: null }`: the draft). It shows a loading line, then a verdict `AppUi::Callout` and a table of the figures (Gaia's PP-018 §6.2 example): expected runs per day, the peak hour (UTC) with its runs, each lane's percent of capacity ("No capacity" when null), each connector quota (percent and calls / limit), database writes per day (and percent); below, the estimate's **Advice** and **Notes** lists when it has any.
   - **Fits** (success callout): the confirm button is **Publish**.
   - **Near** (warning callout): the confirm button is **Publish anyway**, which sends `confirmLoad: true`.
   - **Exceeds** (danger callout): no publish button; the advice says what to change. Cancel closes.
   - **Unknown**, or a verdict the editor doesn't know, or an estimate that failed to load (info callout: "couldn't be checked"): **Publish** stays available, as Gaia fails open.
4. Publish sends `store.createRecord('workflowversion', { workflowId }).save()` (`POST /workflowversion`). Gaia validates the graph (`WorkflowGraph::errors`), checks the load again, writes version N + 1 and sets the workflow Active in one transaction. A **409** (`capacityNearLimit`) or **422** (`capacityExceeded`) carries the estimate in the error's `meta.capacity`; the dialog then shows that estimate in the same view (the load changed since it opened) and stays open. Any other refusal closes the dialog and is shown as in [States and edge cases](#states-and-edge-cases).
5. Success: the dialog closes, the workflow (`version`, `status`) and the version list reload; toast "Version N published"; the label shows "Version N active"; the Unpublished changes tag goes.

### Version switcher
- Loads with the page: `store.query('workflowversion', { query: '(Workflowversion.workflowId : <id>)', sort: 'Workflowversion.number', order: 'DESC', limit: -1 })`.
- Menu: "Draft" (checked while editing) first, then one item per version, newest first: "Version N", with the publisher and age muted ("<user> · 2 days ago"), and an `AppUi::Tag` "Active" on the active one (none when Disabled).
- Picking a version opens it **read-only** and sets the route's `version` query param (`/app/workflow/:id?version=N`), so a run page can link to the version it ran on. Picking "Draft" clears it.
- Under a divider, the last item **Compare versions…** opens [Compare versions](#compare-versions). Shown when the workflow has at least one version.
- Never-published workflow: the switcher is hidden.

### Read-only version view
- The canvas draws the version's `graph` (built into `utils/workflow/graph` from the JSON, no store records); nodes keep their positions. Zoom, pan and selecting a node still work.
- An `AppUi::Banner` ([Banner](../../components/banner.md), `kind` info, not dismissible): "Viewing version N, published <date> by <user>. It can't be edited." with the action **Back to draft**. The design system uses the banner for read-only conditions.
- Palette buttons disabled (the locked look); no drag, connect, edge removal or node menu.
- The selected step's form shows its values with every field disabled; Apply and Remove are hidden.
- Save draft and Publish are hidden; the status label and its menu stay.
- Test run is disabled with the tooltip "Test runs use the draft": Gaia's test run runs the draft graph. Once the [Dry run](#dry-run) panel replaces it, the panel stays enabled and its Source is set to the open version.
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

### Compare versions
Canvas doc §2 "diff between versions", §8 open question settled: a **change list**, not a graph overlay. Built in aprom-5879; no Gaia change (the snapshots are already on `workflowversion.graph`).

Dialog: `AppUi::Modal @size=lg` ([Large modal and bottom sheet](../../components/large-modal-and-bottom-sheet.md)), title "Compare versions".
1. **From** and **To**: two `FormFields::FieldRelate` side by side, options "Draft" (the saved draft) and every version ("Version N · <date>"), newest first. Defaults: From = the version before the open one (or before the active one from the draft), To = the open version or the draft. With one version and no unsaved-draft difference, From = Version 1 and To = Draft. Choosing the same entry twice shows "Pick two different versions." in the To field's message line.
2. **Summary line**: "3 steps added, 1 removed, 2 changed · 4 connections added, 1 removed", or "No differences." with an `AppUi::EmptyState` small when nothing changed.
3. **Steps** (heading with the count): one row per changed node, grouped Added, Removed, Changed in that order, each row: an `AppUi::Tag` (Added `success`, Removed `danger`, Changed `warning`), the step name (wraps anywhere), its kind label muted. A Changed row expands (`AppUi::Accordion`) into a key–value list of the changed settings: the config key's field label from `node-config.js` (the raw key when unknown), old value → new value (values longer than one line as preformatted JSON, wrapping anywhere). A rename shows as the Name setting. Steps that only moved on the canvas are not rows; one muted line at the end says "2 steps only moved."
4. **Connections** (heading with the count): Added and Removed rows "<from step> · <port label> → <to step>", the same tags.
5. Footer: Close.

Rules:
- The util (`utils/workflow/version-diff.js`) takes two graph snapshots in the version shape (the draft is built with the same snapshot builder as [Unpublished changes](#unpublished-changes)) and compares nodes and edges by id; a node is Changed when `name`, `kind` or any `config` key differs (deep compare, key order ignored). An edge has no settings: a changed port or target is one Removed and one Added connection.
- Removed steps and connections take the names from the From snapshot; added ones from the To snapshot.
- From the read-only version view and from the draft the dialog is the same; the canvas doesn't change (highlighting changes on the canvas is out of scope).
- Unsaved draft edits are not part of "Draft"; the dialog says "Unsaved changes aren't included." under the selectors while `graph.hasUnsavedChanges`.
- States: the versions come from the switcher's list (already loaded); if it failed, the menu item is disabled with the same tooltip. Large graphs: the lists render in full; the modal scrolls with the page (design-system §3).
- 1440px: the dialog at `lg` width. ≤860px (820px): same, the selectors stay side by side. ≤600px (390px): bottom sheet; From and To stack; rows wrap; tags stay on the first line.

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

## BPM slices B to F
Specified in aprom-5723 from the Prometheus doc *Process Platform — Workflow canvas, runs and observability views* (§2, §5, §6) and the Gaia doc *Process Platform — Workflow and BPM engine*. Each section names its Gaia contract issue and the Prometheus issue that builds it. Not built yet.

Rules shared by every new step kind below:
- Kinds and ports live in `utils/workflow/node-catalog.js`, fields in `utils/workflow/node-config.js`, labels in `translations/en-us.json` (`views.app.workflow.kinds.*`). Config values are sent as strings, as `NodeConfigRules` requires; lists and maps are JSON as today's `conditions` and `cases`.
- Fields are `FormFields::*` inside `Workflow::StepForm`, help as `@info` tooltips, validation in the field's message line. Gaia validates everything again on Apply (node save) and on Publish (`WorkflowGraph::errors`); its messages use the [publish validation callout](#states-and-edge-cases) and the node's has-errors state.
- A port that only exists while a setting is on (the ask-user `timeout` rule) can't be switched off while it has an edge: Apply refuses with the field error "Remove the edge from <port> first".
- Read-only version view, phone and ACL rules are the editor's: nothing here adds a permission beyond `workflow.update`, except where a section says so.

### Flow steps: parallel split and join
Gaia contract: agaia-5710. Built in aprom-5724.

A new palette category **Flow** (category `flow`), listed after Conditions and before Actors. Category icon `sitemap`; node top rule `--p4m-color-text-muted` (flow steps route, they do no work). The sub-process and loop-over kinds ([below](#sub-process-and-loop-over)) join this category.

| Kind | Palette label | Fields | Ports | Summary on the node |
|---|---|---|---|---|
| `parallel_split` | Parallel split | Name only | `out`, **several edges allowed** | "Runs 3 branches at once" (its edge count; "Connect two or more steps" with fewer than two) |
| `join` | Join | **Wait for** (`mode`, required: `all`, `any`, `n`), **Branches** (`count`, only for `n`) | `done` | "Waits for all branches" · "Continues on the first branch" · "Waits for 2 of 3 branches" |

- **Wait for** is an `AppUi::Segmented` with `@label` ([Segmented](../../components/segmented.md)): All · Any · Some. `@info`: "All: continue once every branch arrives. Any: continue on the first branch; later ones are absorbed. Some: continue once the given number of branches arrive."
- **Branches** is a `FormFields::FieldText @type="number"`, min 2, whole numbers, shown only for Some. `@info`: "How many branches must arrive before the join continues." The editor checks "Use 2 or more" (whole numbers only) on blur and again on Apply; "more than the incoming edges" is Gaia's publish error. Switching Wait for away from Some drops `count` from the config on Apply.
- Connecting: from a split's `out` port every drag adds another edge (a second edge to the same step isn't added; the target step flashes its has-errors outline briefly and an info toast says "This branch already exists"). From any other port a new edge still replaces the old one (`graph.connect`, "a port leads to one node"). The split's edges fan out from the one port; each keeps its own remove control.
- Catalog change: `CATEGORIES` in `node-catalog.js` gains `flow` after `condition` (see [New components](#new-components-for-approval) #1).
- Edge cases (Gaia's publish errors, shown in the callout): fan-out from any other node can't happen in the editor; a join with fewer than two incoming edges; Branches above the incoming edges; a join fed by branches from different splits. A failure in one branch fails the run and cancels the others (until an [error path](#error-paths) catches it).

### Error paths
Gaia contract: error ports agaia-5711, retry override agaia-5712, compensation agaia-5714. Built in aprom-5727 (the "Open <workflow>" menu item is not built yet).

#### Error ports
Every action and actor step can catch its own failure instead of failing the run. The ports are named outputs like any other:

| Port | Label on the node | Taken when |
|---|---|---|
| `error` | Any error | the step failed and no more specific error port matches |
| `error:retryable` | Retries used up | a technical failure (timeout, 5xx) still fails after the retries |
| `error:non_retryable` | Can't be retried | the step failed in a way a retry won't fix |
| `error:needs_attention` | Needs attention | the step failed in a way a person must look at |
| `error:timeout` | Timed out | the step ran out of time |

- The step form gains **Error outputs** (`FormFields::FieldMultiSelect`, [Select and relate fields](../../components/select-and-relate-fields.md)), listing the five labels above. `@info`: "Add an output for a kind of failure. The run continues there instead of failing; the error is available to the next step as {error.class} and {error.message}. A specific output wins over Any error."
- Apply draws the chosen ports under the step's normal ports, after a divider, with their labels in `--p4m-color-danger`; edges from them are drawn in `--p4m-color-danger` (solid; dashed danger stays the invalid-edge look). Colour is secondary: every error edge starts at its labelled port, and hovering or selecting the edge shows the port label ("Any error") at its start, as the port label is the cue that holds without colour. New canvas variant: see [New components](#new-components-for-approval).
- No config key: Gaia knows an error port from its edge. On load the editor shows the error ports that have an edge. A port chosen but left unconnected stays in editor state while the page is open and is drawn with the tooltip "Not saved until connected"; after a reload it is gone (Publish doesn't need it). Deselecting a port that has an edge is refused with the shared rule's field error "Remove the edge from <port> first" (the editor knows the port from its edge).
- Not offered on triggers, conditions, flow and timer steps (they don't fail on their own). A sub-process keeps its own `failed` port; Error outputs are offered there too. `run_agent` keeps its own `failed` port (with `needs_input`, `blocked`, `limit`): its error outputs catch only failures of the step itself (the agent couldn't be started or the call broke), while the agent reporting failure still takes `failed`. On any step a specific error port wins over `error`, and `error` wins over failing the run.

#### Retry override
- The step form gains a **Retries** section (an `AppUi::Accordion` section, closed by default, [Accordion](../../components/key-value-list-timeline-accordion-milestone.md)) on the same steps as Error outputs. Config `retry`: `{ maxAttempts, backoffBase, backoffMax }`, each optional, strings.

| Field | Component | `@info` |
|---|---|---|
| Attempts (`retry.maxAttempts`) | `FormFields::FieldText @type="number"`, min 1 | "How many times the step runs before it fails. 1 means no retry. Empty uses the system default." |
| First wait (`retry.backoffBase`) | `FormFields::FieldText @type="number"`, min 1 | "Seconds before the first retry; each retry waits longer. Empty uses the system default." |
| Longest wait (`retry.backoffMax`) | `FormFields::FieldText @type="number"`, min 1 | "The most seconds between two retries. Empty uses the system default." |

- Empty fields are left out of the config; an all-empty section saves no `retry` key. The editor checks whole numbers ("Use a whole number of 1 or more"); the system maximum is Gaia's and its message shows on Publish. The section header shows "Default" or a short summary ("3 attempts").

#### Compensation (undo)
- Action steps get **Undo step** (`FormFields::FieldSwitch`) in the step form. `@info`: "When a later step fails the run, undo what this step did: the steps on its compensate output run, newest first, before the run fails." On, Apply adds the port `compensate` (label "On undo"), after the error ports.
- Edges from `compensate` are dashed in `--p4m-color-text-muted`, so an undo path reads apart from the normal flow. The undo path is ordinary action steps ending at End.
- Gaia's publish rules (shown in the callout): an undo path has no triggers, waits, splits or error ports, and is reached only from `compensate`.
- Run side: the run takes the status **Compensating** while the undo paths run; see [Run detail](#run-detail).

### User task
Gaia contract: agaia-5715 (task), agaia-5716 (deadline and escalation). The editor half is built in aprom-5726 (the completion callout is not: see the contract gap below).

An actor kind next to Run agent and Ask user: `user_task`, palette label **User task**, port `done` (+ `timeout`, below). Summary "Task for {issue.assignee}: <title>".

| Field | Component | `@info` |
|---|---|---|
| Title (`title`, required) | `FormFields::FieldText` (field type `text`, expressions allowed) | "What the person is asked to do; shown on their task." |
| Assignee (`assignee`, required) | today's `user` field type (`Workflow::ActorPicker`) | "A person, an expression such as {issue.assignee}, or a role in the record's project as {role:Developer}." |
| Fields (`fields`, at least one) | a row list: field picker (`FormFields::FieldRelate`, the trigger's payload fields from `workflowCatalog`) + **Required** (`FormFields::FieldCheckbox`) + remove; "Add field" ([Dotted add button](../../components/dotted-add-button.md)) | "The record fields the person fills in to complete the task. Their values are saved on the record under the person's name." |
| Deadline (`deadline`, optional) | `FormFields::FieldText`, ISO-8601 duration, the Delay format check | "How long the person has, such as P2D. Empty waits until they finish." |
| When late (`escalation`, shown with a deadline) | `AppUi::Segmented` with `@label`: Reassign · Notify · Timeout output | "Reassign: give the task to someone else. Notify: tell people and keep waiting. Timeout output: continue on the timeout output." |
| Reassign to / Notify (shown for Reassign or Notify) | `user` field type (`Workflow::ActorPicker`; several for Notify) | "Who gets the task" / "Who is told the task is late" |

- `timeout` is a port only while a deadline is set **and** When late is Timeout output (the ask-user rule: drawn at the bottom, Publish refuses it unconnected, clearing it with an edge is refused).
- Secure fields aren't offered in the field picker (Gaia refuses them). Removing the last field is refused ("Add at least one field").
- Config keys for the escalation targets follow agaia-5716; the building issue takes the names from Gaia's `NodeKindCatalog`.

#### Where the assignee completes it
- The assignee gets a notification (as for Ask user) that opens the record.
- On the record's page (the issue page first) a task shows as an `AppUi::Callout` (`@variant="info"`, title "Task from <workflow>: <title>") above the comments, with the task's fields as the issue form's own `FormFields::*` controls and **Complete** (`AppUi::Button` primary; loading and disabled while the request runs, so a double click sends once). Required fields follow the form rules (on submit focus the first invalid one). Success: toast "Task completed", the callout goes and the issue re-reads; a 422 shows Gaia's field messages in the fields. If the task was meanwhile completed by another role member, reassigned or timed out, Gaia's 403/409/422 shows its message in an error toast, the task is re-read and the callout goes.
- Shown only to the assignee (or a member of the assigned role); others see nothing. This is UI only: Gaia must refuse a completion from anyone else.
- **Contract gap:** agaia-5715 completes the task through the reply path (`UserReplies`), which today reads comments, and comments can't carry field values; it also has no read of "my open tasks on this record". The completing request (e.g. a PATCH on the waiting `workflowactorstep` with the values) and that query need a Gaia issue before this part is built. The issue page spec gains the callout in the same issue.

### Sub-process and loop over
Gaia contract: agaia-5717 (sub-process, called trigger), agaia-5718 (loop over). Built in aprom-5727 (the "Open <workflow>" menu item is not built yet).

| Kind | Category | Palette label | Fields | Ports | Summary |
|---|---|---|---|---|---|
| `called` | trigger | Called by a workflow | **Inputs** (`inputs`: names), **Outputs** (`outputs`: name → expression) | `NEXT` (as every trigger) | "Called with issue, reason" (its input names) |
| `sub_process` | flow | Sub-process | **Workflow** (`workflowId`, required), **Inputs** (`inputs`: name → expression) | `done`, `failed` | "Runs <workflow>" |
| `loop_over` | flow | Loop over items | **Items** (`items`, required), **Workflow** (`workflowId`, required), **Mode** (`mode`), **At once** (`maxParallel`) | `done`, `failed` | "For each in {issue.subtasks}: <workflow>" |

- **Workflow** is a `FormFields::FieldRelate` (relate-simple, searchable) of the workflows in scope other than this one whose active version has a `called` trigger (`store.query('workflow', …)`, then each candidate's latest `workflowversion`). `@info`: "The workflow to run. It must start with Called by a workflow and be active; the run uses its version active when this run started." A workflow picked earlier that no longer qualifies (disabled, deleted or its trigger changed) is kept in the config and shown as its saved name with the has-errors state and Gaia's publish error, since the field has no option for it; picking another clears it. Cycles (A calls B calls A, at any depth) are Gaia's publish error; the picker only leaves out this workflow.
- **Inputs** on a sub-process: one row per input the called trigger declares (read from the chosen workflow's active version), the name fixed, the value a `FormFields::FieldText` (field type `text`). Changing the workflow resets the rows. `@info`: "What the called workflow gets. Use expressions such as {issue.id}."
- **Inputs** on the called trigger: rows of a name (`FormFields::FieldText`) with remove and "Add input"; **Outputs**: rows of name + expression. Names are letters, digits and underscores ("Use letters, digits and _").
- The rows are one new domain component, `Workflow::MappingList` (name, optional value; fixed or free names); see [New components](#new-components-for-approval). Proposed: `Workflow::MappingList` takes an optional per-row block for the value control, and the user task field list uses it with `FormFields::FieldRelate` + `FormFields::FieldCheckbox` (one component, not two). New components #5 is the fallback if the reviewer turns the block down.
- **Items** is a `FormFields::FieldText` (field type `text`). `@info`: "An expression that gives a list, such as {issue.subtasks}. Each item starts one run of the workflow with item and index. At most 1,000 items by default."
- **Mode** is an `AppUi::Segmented` with `@label`: One at a time · At once. **At once** (`maxParallel`) is a `FormFields::FieldText @type="number"`, min 1, shown only for At once. `@info`: "How many runs go at the same time. Gaia caps it."
- The node's "more" menu gains **Open <workflow>** (opens the called workflow's editor) on both kinds.
- Edge cases: the child's outputs become the step's outputs (`done`); a failed child takes `failed`; an empty list goes straight to `done`; too many items fails the step at run time (run page). A workflow whose trigger is `called` can't be started by events or test runs: its dry run needs sample inputs (see [Dry run](#dry-run)), and Recent runs lists the runs other workflows started, each with a link to its parent run.

### Workflow kind
Gaia contract: `Workflow.kind` (agaia-5722, PP-010). Built in aprom-5730.

- Create (`app.workflow.create`): the details box shows **Kind** first, an `AppUi::Segmented` with `@label`: Business workflow · Integration flow. `@info`: "Business workflows run project processes on the full canvas. Integration flows connect outside systems and are managed by workspace admins." Default Business workflow.
- Integration flow is offered only to users with `workspace.update` (the workspace-admin right in `services/acl.js`); without it the control isn't shown and the kind is Business workflow. Gaia enforces the rule; a 403 on save shows its message in an error toast. A user without `workspace.update` who opens an existing integration flow sees it read-only (as without `workflow.update`: the read-only version view rules, no Save draft or Publish); it stays in the workflows list with its kind.
- After the first save the kind is read-only: the details box shows it as text ("Business workflow") with no control; an integration flow also shows an `AppUi::Tag` "Integration flow" next to the status label in the head.
- The workflows list shows the kind (aprom-5730 adds the column to [Workflows](workflows.md)).
- Today the kind changes nothing else in the editor; the integration palette group and the guided integration-flow builder are out of scope (Integrations admin UI doc).

### Dry run
Gaia contract: the dry-run executor agaia-5720 and `Workflowdryrun` agaia-5721 (PP-018). Built in aprom-5729. Replaces the **Test run** box and `Workflow::TestRunBox`; the box keeps its place in the right column.

**Dry run** box (`AppUi::Box` info), top to bottom:
1. **Source** (`FormFields::FieldRelate`, relate-simple): Draft (default; the saved draft), then Version N, newest first, from the version list the page already loads. In the read-only version view it starts on that version.
2. **Sample**: today's picker (an issue id, or the milestone picker for milestone triggers). For a `called` trigger: one `FormFields::FieldText` per declared input instead.
3. **Outcomes for waiting steps** (`AppUi::Accordion` section, closed, its header "Outcomes (3 waiting steps)"): one `FormFields::FieldRelate` per wait step in the chosen graph (actors, timers), labelled with the step's name, options its ports, default the first port. The rows are rebuilt from the chosen graph whenever Source changes or the draft is saved; a choice is kept only while its node and port still exist. Waiting steps inside a called sub-process or loop child are not listed: the dry run doesn't enter child workflows (the step shows as "Not simulated" in the trace and takes `done`). `@info` on the section: "Waiting steps don't wait in a dry run; pick the output each one takes."
4. **Run dry run** (`AppUi::Button` primary, icon `play`) and the hint "Nothing is saved or sent: changes are only shown."
5. The result (below).

Flow:
- `store.createRecord('workflowdryrun', { workflowId, source: 'draft' | <version id>, sample, outcomes: { <nodeId>: <port> } }).save()` answers 201 with status `queued`; the editor then polls `findRecord('workflowdryrun', id, { reload: true })` every 2 seconds until the status is anything other than `queued` or `running` (`done`, `failed`, or a status Gaia adds later, such as `cancelled`, shown with Gaia's message). The polling stops when the user leaves the page. It gives up after 2 minutes or three failed polls in a row (network error, 404 because the dry run is gone): an `AppUi::Callout` `@variant="danger"` "The dry run didn't finish. Try again." and the button is enabled again. Only the response for the current dry run id is applied; a late answer for an older id is dropped.
- While it runs the button shows its loading state and is disabled (one dry run at a time); after 5 seconds the hint becomes "Still working…" (the interactive-call pattern of the canvas doc §4, without the later notification: there is no completion event yet).
- Any change to the graph, the Source, the Sample or the Outcomes clears the shown result and the path highlight (a result never names nodes that changed under it).
- Disabled with "Save first" while the draft has unsaved changes and the Source is Draft (today's `saveFirst` / `saveGraphFirst`); without `workflow.update` the box is hidden.

Result:
- The canvas highlights the path: the nodes and edges in `result.path` take the existing ran / taken look (`@trace`); steps not reached stay as they are.
- Under the button, the **trace**: an `AppUi::Accordion`, one section per step in trace order; the header has the step name, its kind, the port taken and the duration; the body has Inputs, Outputs, **Change** (the recorded effect: for an internal write the fields it would change, old → new, as a key–value list ([Key–value list](../../components/key-value-list-timeline-accordion-milestone.md), `.app-ui-key-value-list`); a recorded agent request as JSON) and the error, JSON preformatted and wrapping anywhere. Steps of parallel branches show their branch ("Branch 2") in the header.
- Selecting a node on the canvas opens its section; a step with an error opens by default and its node takes the has-errors state.
- Validation errors in the result: an `AppUi::Callout` `@variant="danger"` at the top of the box, "The dry run found problems:" with one line per message.
- Status `failed`: an `AppUi::Callout` `@variant="danger"` with Gaia's message; the trace shows what ran before it.

Edge cases: a sample outside the user's projects is Gaia's 403 (error toast); the step budget stops a long graph (Gaia's message in the callout); a dry run older than 7 days is gone (the panel never reopens old ones); the capacity verdict and recorded-event samples are out of scope (canvas doc §6).

### Run detail
Gaia contract: tokens agaia-5708 / agaia-5709, split and join agaia-5710, error classes agaia-5711, retry agaia-5713, compensation agaia-5714, sub-processes agaia-5717 / agaia-5718. Built in aprom-5728.

Today a run's steps show in `Workflow::RunStepsBox` under the editor (`Workflow::RunsBox` lists the runs); the [Workflow run](workflow-run.md#run-page) page (aprom-5871) is specified for them. aprom-5728 builds these rules in `Workflow::RunStepsBox`, the surface that exists today; when the run page is built it takes the box over with them. The model attributes used below (`workflowrunstep.tokenId`, attempts and deadline, `workflowrun.parentRunId`) don't exist in `app/models/` yet: aprom-5728 adds them from Gaia's fields.

Step timeline:
- Steps are grouped by `tokenId` (`workflowrunstep.tokenId`). The run's first token is one column in `sequence` order. After a split step, its branches show **side by side**, one column per token, ordered by each token's first `sequence`, under a small heading "Branch 1", "Branch 2"; the join's step continues in one column. A branch absorbed by a join ends with the muted line "Absorbed by <join>".
- Nested splits nest the columns when Gaia gives a token its parent (`Runtoken.parentTokenId`); without it every branch is a column at the same level.
- Each step row keeps today's content (kind, status, port, error, inputs and outputs) and adds:
  - **Waiting** steps: "Waiting until <date>" (the step's deadline as Gaia exposes it; relative date with the exact one in the tooltip), or "Waiting" with none.
  - **Failed** steps: the error class as an `AppUi::Tag` ("Retries used up", "Can't be retried", "Needs attention", "Timed out"), and the error port taken when one caught it ("Continued on Can't be retried").
  - **Attempts**: "3 attempts" when a step ran more than once.
  - **Sub-process** steps: a link "Run #<n> of <workflow>" to the child run (`store.query('workflowrun', { query: '(Workflowrun.parentRunId : <id>)' })`); loop-over steps: "5 runs" with the first 20 child run links, failed first (sorted by Gaia: the query orders by status, then sequence) and "View all" to the runs list filtered by the parent run.
- ≤860px: branches stack one under another, each under its "Branch N" heading; nothing scrolls the page sideways.

Statuses: an `AppUi::Tag` with `@variant`, as the run status badge (today `runs-box.hbs` prints `run.status` raw). `AppUi::StatusLabel` isn't used: it is the issue-status badge, coloured from the store's issue statuses.

| Run status | Label | `AppUi::Tag @variant` |
|---|---|---|
| `queued` | Queued | default |
| `running` | Running | primary |
| `waiting` | Waiting | info |
| `compensating` | Compensating | warning |
| `completed` | Completed | success |
| `failed` | Failed | danger |
| `cancelled` | Cancelled | default |

- While a run is `queued`, `running`, `waiting` or `compensating` the open steps view reloads the run and its steps every 5 seconds, stopping on any other status or when the user leaves; three failed reloads in a row stop it with an error toast.
- **Compensating**: the undo steps follow the failed step under the heading "Undo", newest first, each as a normal step row; a failed undo step shows its error and the next one still runs. When they finish the run shows Failed.

Retry from failed step:
- On a failed run that isn't a test run and didn't compensate (a run that went through Compensating has undone its steps, so it isn't offered), and whose failed step isn't inside a sub-process or loop child (retry the child run instead): **Retry from failed step** (`AppUi::Button` secondary, icon `refresh`) in the run's tools (the run page head once built). Shown only with `workflow.update`, the right Gaia checks for changing a run (agaia-5649 / agaia-5713; the building issue confirms the key from Gaia and maps it in `services/acl.js`); a user with only `workflow.read` doesn't see it. A 403 despite the button shows Gaia's message in an error toast.
- Click: `run.status = 'running'; run.save()` (PATCH `/workflowrun/{id}`). First a confirm (`AppUi::Modal`, [Confirm dialog](../../components/confirm-dialog.md), not `@tone=danger`): "Retry from <step name>? The step runs again, including anything it sends or creates." The button shows its loading state and stays disabled until the run has reloaded, so a double click or a second user's click sends once (the late one gets the 422 below); success: toast "Retrying from <step name>", the run and its steps reload and the view reloads as for a running run (above); the retried step shows a second attempt.
- A 422 (the run isn't failed any more, the chain budget refuses it) shows Gaia's message in an error toast and reloads the run.
- Out of scope here: retry from any step (canvas doc §5). Replay with the same input, step detail, the trace link and the stuck-runs list are specified in [Workflow run](workflow-run.md).

### Connector action inputs
Gaia contract: the connector catalog's input schema (Integrations), Transform D-002 (expression tree), D-013 (value map), Workflows D-019 (transform step). Integrations admin UI doc §4 and §5 (step level), Workflow canvas doc §2. Not built yet; each part has its own issue (aprom-5936 inputs, aprom-5939 expression editor).

An action step kind `connector_action` (category Actions, palette label from the connector's action title). Its form: Name, **Connection** (`FormFields::FieldRelate`, the workspace's connections of that connector), then **Inputs**, then the usual outputs and Apply / Remove.

#### Inputs
One row per property of the action's input schema, in schema order, inside one `Workflow::InputMapping` list (built from `Workflow::MappingList`, see [New components](#new-components-for-approval-connector-mapping)). Each row has:
- the **title** as the row label, a **required marker** when the schema lists it as required, and an info icon whose tooltip is the property's `description` (house rule: help is an info icon, never text under the field);
- a **mode** control, `AppUi::Segmented` with `@label` "Value from": From a field · Fixed value · Map values · Expression;
- the mode's control (below).

| Mode | Control | Saved as |
|---|---|---|
| **From a field** | `FormFields::FieldRelate` (relate-simple, searchable): the trigger's payload fields from `workflowCatalog`, plus `vars.<name>` from earlier transform steps (see [Transform step](#transform-step)) | `{ "path": "<field path>" }` |
| **Fixed value** | by the property's type: `FormFields::FieldText` (string), `FormFields::FieldText @type="number"`, `FormFields::FieldSwitch` (boolean). When the property has remote choices: `FormFields::FieldRelate` of the choices (the stored value is the choice's id) | the literal |
| **Map values** | the [value map](#value-maps) | `{ "expr": <valueMap tree> }` |
| **Expression** | the [expression editor](../../components/expression-editor.md) | `{ "expr": <tree> }` |

- Default mode is From a field when the property's name matches a payload field, else Fixed value. Switching mode keeps the old value in the row until Apply, so switching back restores it; Apply saves only the active mode.
- Required rows with no value show the field's validation message ("Required") on blur and on Apply (first invalid focused); Gaia's publish errors show at the row (has-errors state) and as the node's has-errors state.
- A schema property of an object or list type that no mode can fill offers Expression only.

#### Value maps
Mode **Map values** (`Workflow::ValueMapTable`):
1. **Source field**: `FormFields::FieldRelate` as in From a field.
2. **Rows**: our value → their value, with remove, and "Add row" ([Dotted add button](../../components/dotted-add-button.md)).
   - *Our side* is a picker by the source field's kind: issue type → `FormFields::FieldRelate` of `Issuetype` records (stored by **id**, shown by name); priority → `FormFields::FieldRelate` of the priority options; status → `FormFields::FieldRelate` of the project statuses; any other field → `FormFields::FieldText`.
   - *Their side* is the property's remote choices when it has them (`FormFields::FieldRelate`, with the states below), else `FormFields::FieldText`.
3. **Default**: the value when no row matches (same control as their side), with "Nothing (leave unset)" as an option. `@info`: "Used when the record's value matches none of the rows."
- A value used in two rows is refused ("Already mapped"). Saved as the valueMap tree of Transform D-013: `{ "expr": { "fn": "valueMap", "args": [<source>, <pairs>, <default>] } }`; the building issue takes the exact node names from Gaia's catalog.
- On phones the rows stack: our value above their value, remove at the top right (44px).

#### Create issue: Priority and Status
- **Priority** (every flow): Pick is a `FormFields::FieldRelate` of Gaia's priorities (the `issuepriority` list, stored by key, labelled from `views.app.issue.lists.priority.<key>` with Gaia's label as the fallback). There is no free text and no expression; an event's values go through Map values (integration flows), whose right column is the same list.
- **Status** (integration flows only, after Project): Pick is a `FormFields::FieldRelate` of the chosen project's statuses plus the global ones, stored by id; empty leaves Gaia's default status. Map values has the same statuses as its right column. While the project is unset or an expression, the info-icon tooltip says "Pick a project to choose from a list."
- **Warning:** a saved step whose Priority or Status is a raw template string such as `{event.issue.fields.priority.name}` shows an `AppUi::Callout` (variant warning) under the field: Gaia refuses values that aren't its own, so pick one from the list or use Map values.

#### Set field: Value and Set status: Status
- **Value** follows the chosen **Field** (changing the field clears the value). When the field is `priority`, `typeId`, `milestoneId` or `owner` the value is a `FormFields::FieldRelate`: Gaia's priorities (stored by key), the issue types, the milestones or the members of the workflow's scope projects (stored by id; with several scope projects each entry is labelled "Name (Project)"; no scope means every project). In integration flows Pick / Map values applies, with the same list as the right column. Any other field keeps the `FormFields::FieldText`. Expression mode is out of scope.
- **Status** (Set status) is a `FormFields::FieldRelate` of the distinct status names of the scope projects plus the global statuses, saved by **name** (Gaia matches it per project).

#### Remote choices states
A property with choices loads them through Gaia from the connection (the same path as Test connection). The choice control (Fixed value and the value-map's their side) shows one of:
| State | Shows |
|---|---|
| Loading | the control disabled with `AppUi::Loader` inline; after **5 s** the hint "Still loading…"; stops at **60 s** and becomes Failed with "Timed out" |
| Loaded | the options; **Refresh** (icon button, `refresh`, tooltip "Reload the choices") beside the control re-queries and keeps the value if it is still offered |
| Failed | `AppUi::ErrorState` inline with Gaia's message and **Retry** |
| Empty | "No choices found" with Refresh |
| Waiting on another field | the control disabled, hint "Pick a <field title> first" (e.g. "Pick a project first"), when the property's choices depend on another property; changing that field clears the dependent value and reloads the choices |
- A saved value that is not among the choices (deleted remotely) stays shown as its saved value in the has-errors state; it is not dropped silently.
- Choices are cached per connection, property and parent value while the editor is open; Refresh bypasses the cache. Leaving the page stops pending loads.

#### Transform step
Gaia contract: Workflows D-019. A step kind `transform`, category Actions, palette label **Transform**, one port `done`.
- Form: **Outputs**, rows of an **output name** (`FormFields::FieldText`, letters, digits and `_`, unique: "Use letters, digits and _") and an **expression** ([expression editor](../../components/expression-editor.md)), remove, "Add output". At least one row.
- Later steps see each output as `vars.<name>` in their field pickers (From a field, value-map source, expression editor field slots), listed under a group "Variables" with the producing step's name. Only steps that come before on every path to the step are offered; deleting or renaming an output flags the steps that read it (has-errors with "Unknown variable vars.<name>").
- Summary on the node: "Sets <name>, <name>" (truncated with a tooltip).
- The preview of each row's expression uses the same sample as the editor ([Sample and preview](../../components/expression-editor.md#sample-and-preview)).

#### New components for approval (connector mapping)
Design-system §13 R1 and §17: these need the reviewer's approval before their issues are built.
| # | What | Built from |
|---|---|---|
| 11 | `Workflow::InputMapping`: one row per schema property (label, required marker, info tooltip, mode, control) | `Workflow::MappingList` per-row block, `AppUi::Segmented`, `FormFields::*` |
| 12 | `Workflow::ValueMapTable`: source field, our/their rows, default, "Add row" | `Workflow::MappingList`, `FormFields::FieldRelate`, `FormFields::FieldText`, Dotted add button |
| 13 | `Workflow::RemoteChoices` wrapper: the loading, failed, empty and waiting states with Refresh around a `FormFields::FieldRelate` | `FormFields::FieldRelate`, `AppUi::Loader`, `AppUi::ErrorState`, `AppUi::Button` |
| 14 | `Workflow::ExpressionEditor` (root), `Workflow::ExpressionNode` (one tree node) and `Workflow::ExpressionPreview` (sample and preview panel) | specified in [Expression editor](../../components/expression-editor.md); `FormFields::*`, `AppUi::Dropdown`, `AppUi::Accordion`, `AppUi::Callout` |

Edge cases: a connector action whose catalog version changed keeps rows for properties that still exist and lists dropped ones in a warning `AppUi::Callout` "These inputs no longer exist: …" with a remove button; a connection that was disabled or deleted shows the Connection field in has-errors and the choices in Failed.

### New components for approval
Design-system §13 R1 and §17: everything below is built from documented components, but these are new components, variants or options and need the reviewer's approval before their issues are built.

| # | What | Kind | Used by |
|---|---|---|---|
| 1 | `Workflow::CanvasNode` flow category look (top rule `--p4m-color-text-muted`, icon `sitemap`), and the `flow` entry in `CATEGORIES` (`node-catalog.js`) | variant of a documented component ([Workflow canvas](../../components/workflow-canvas.md)) | split, join, sub-process, loop over |
| 2 | `Workflow::CanvasNode` error port group (divider, danger labels) and the `compensate` port; `Workflow::FlowCanvas` danger edges from error ports and dashed muted edges from `compensate` | variant | error paths |
| 3 | `Workflow::FlowCanvas` / `utils/workflow/graph` several edges from a split's `out` port | behaviour change of a documented component | split |
| 4 | `Workflow::MappingList`: rows of a name (fixed or free) and an optional value, remove, "Add" | new domain component (`FormFields::FieldText` + `AppUi::Button` + Dotted add button) | called trigger, sub-process, user task field list (per-row block) |
| 5 | User task field list (field picker + Required + remove) | fallback only, if #4's per-row block is turned down | user task |
| 6 | `Workflow::RunStepsBox` branch columns and the Undo group | new layout of a documented part | run detail |
| 7 | Run status badge: `AppUi::Tag` with a `@variant` per run status (the table above, `compensating` new) | new use of a documented component (replaces the raw status text) | run detail, recent runs |
| 8 | `Workflow::DryRunBox` replacing `Workflow::TestRunBox` | new domain component (Box, FieldRelate, Accordion, Callout, key–value list) | dry run |
| 9 | The user-task callout on the issue page | composition of `AppUi::Callout` + `FormFields::*` (needs the Gaia contract above) | user task |
| 10 | Compare versions dialog: two `FormFields::FieldRelate`, a change list of Added / Removed / Changed rows (`AppUi::Tag` + accordion with a key–value list) | new composition in `AppUi::Modal @size=lg` | [Compare versions](#compare-versions) |
| 11–14 | Connector input mapping, value map table, remote choices and the expression editor | new domain components | see [Connector action inputs](#new-components-for-approval-connector-mapping) |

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
- BPM slices B to F, specified above (aprom-5723):
  - Parallel split and join: aprom-5724.
  - Run detail (branches side by side, waits with deadlines, error classes, Compensating, sub-process links, Retry from failed step): aprom-5728.
  - Dry run panel replacing the test run: aprom-5729.
  - Kind on create: aprom-5730.
  - Error ports, retry override and compensation: aprom-5725 (Gaia agaia-5711, agaia-5712, agaia-5714).
  - User task with deadline and escalation, and where the assignee completes it: no Prometheus issue yet (agaia-5715, agaia-5716); completing it needs a Gaia contract first (see [User task](#where-the-assignee-completes-it)).
  - Called trigger, sub-process and loop over: no Prometheus issue yet (agaia-5717, agaia-5718).
  - The new components and variants in [New components for approval](#new-components-for-approval).
- Run screens (aprom-5865), each specified with its issue:
  - Compare versions as a change list: [Compare versions](#compare-versions), aprom-5879.
  - The run page with Cancel, the pinned version and the correlation id: [Workflow run](workflow-run.md#run-page), aprom-5871; the editor's run panel becomes a recent-runs box linking there.
  - The runs list of a workflow: [Runs list](workflow-run.md#runs-list), aprom-5872.
  - Step detail with attempts and deliveries: [Step detail](workflow-run.md#step-detail), aprom-5874.
  - Replay with the same input: [Replay](workflow-run.md#replay), aprom-5875 (needs a Gaia replay action).
  - Open trace for operators: [Correlation id and trace](workflow-run.md#correlation-id-and-trace), aprom-5876.
  - Stuck runs in the workspace: [Stuck runs](workflow-run.md#stuck-runs), aprom-5878.
  - The issue's Automation runs box and the "Automation running" tag: [Issue detail](../issues/issue-detail.md#automation-runs-and-the-running-tag), aprom-5873 and aprom-5877.
- Still out: a masked duration input for the timer fields, the integration palette group, the capacity verdict in the dry run, interactive calls (canvas doc §4).
