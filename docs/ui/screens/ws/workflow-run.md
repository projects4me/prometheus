# Workflow run

> **Phase 4 spec, in force.** Canvas artboard `WorkflowRun`. Design rules: [design system](../../design-system.md).

This spec covers the run screens of the Process Platform canvas doc (*Workflow canvas, runs and observability views*, §3, §5, §7, §8): the [run page](#run-page) with its [step detail](#step-detail), [Cancel](#cancel-run), [Replay](#replay) and [trace link](#correlation-id-and-trace), the [runs list](#runs-list) of a workflow, and the workspace's [stuck runs](#stuck-runs). The runs of one issue and the "Automation running" tag are on the [issue page](../issues/issue-detail.md#automation-runs-and-the-running-tag); the version diff is in the [workflow editor](workflow.md#compare-versions).

| | |
|---|---|
| Route | **NEW routes**: `app.workflow.run` (`/app/workflow/:workflow_id/run/:run_id`), `app.workflow.runs` (`/app/workflow/:workflow_id/runs`), `app.workspace.runs` (`/app/workspace/:shortcode/runs`). Each goes in `app/router.js` and in `services/acl.js` `routeMaps` (`workflow.read` for the first two, `workspace.read` for the third). |
| Today | none as pages. `app/templates/app/workflow/page.hbs` opens `Workflow::RunsBox` (runs: started, record, status) and `Workflow::RunStepsBox` (steps with branches, waits, error classes, attempts, the Undo group, sub-process links and Retry from failed step, from aprom-5728) in a panel under the editor |
| Page pattern | detail (run page); list (runs list, stuck runs) |
| Change | new screens (from existing parts) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/workflow-run-desktop.png) | ![Phone](img/workflow-run-phone.png) |

The images predate this revision: they still show the Log region (dropped) and no correlation id. The text below is in force.

## Purpose
Follow one run of a workflow: which steps ran, on which version, how long each took, what each step got, returned and sent, why it failed; cancel, retry or replay it; and find the runs that need someone's attention.

## Run page

### Regions
1. **Page head** (`AppUi::PageHead`): title "Run <ref>" as `h1` (see [Run reference](#run-reference)), the workflow name as subtitle (link to the editor), the run status badge next to the title (`AppUi::Tag` with the `@variant` from the editor spec's [run status table](workflow.md#run-detail)), back link to the workflow editor. Breadcrumb Workflows / <workflow> / Runs / Run <ref>. On the right, in this order, each only when it applies (see the actions below): **Retry from failed step** (secondary, icon `refresh`), **Replay** (secondary, icon `play`), **Cancel run** (danger).
2. **Run error** (main column, above the steps): on a failed run, an `AppUi::Callout` `@variant="danger"` with the run's `error` ([Callout](../../components/callout-and-alert.md)).
3. **Steps** ([Box](../../components/box.md) primary, no padding, main column, title "Steps"): `Workflow::RunStepsBox` as aprom-5728 built it under the editor: token columns for parallel branches, waits with their deadline, error-class tags, attempts, the Undo group, sub-process links, polling while the run is active. Each step row expands ([Accordion](../../components/key-value-list-timeline-accordion-milestone.md) → `AppUi::Accordion`) into its [step detail](#step-detail); the failed step opens by default.
   **Trigger data** ([Box](../../components/box.md) primary, main column, below Steps, title "Trigger data"): collapsed by default, with a Show/Hide button in the box tools. Open, it shows the run's `inputs` (a webhook run's body is under `event`) as a `Workflow::DataTree`; a run without inputs shows "This run was started without trigger data." Gaia stores `inputs` as JSON text; the `workflowrun` serializer parses the top level.
4. **Run** (side column, box primary, title "Run"): key–value list (`.app-ui-key-value-list`, [Key–value list](../../components/key-value-list-timeline-accordion-milestone.md)):
   - **Status**: the status badge again, with "since <relative time>" muted.
   - **Trigger**: the trigger's label from the node catalog (`utils/workflow/node-catalog.js`, as the editor's palette shows it: "Issue status changed"), looked up by the run's `eventName`; "Called by Run <ref>" (link) for a child run (`parentRunId`); the raw `eventName` when the catalog has no entry.
   - **Record**: `entityType` + the record; an issue links to the issue page ("aprom-4712 <subject>", subject wraps); other types show the type and id as text.
   - **Started**: `startedAt` as a relative time with the exact time in the tooltip ([Tooltip](../../components/tooltip.md)).
   - **Duration**: `finishedAt − startedAt` ("2m 14s"); "Running for 2m" while active (updates with the polling).
   - **Version**: "Version N", a link to the read-only version view (`app.workflow.page` with `?version=N`, editor spec [Version switcher](workflow.md#version-switcher)). When the run pinned other workflows (`pins`: called sub-processes, Workflows D-011), a muted list under it: "<workflow> · version N", each a link to that workflow's version view.
   - **Agent**: `AppUi::UserChip` when a `run_agent` step ran (from the step's inputs, as today).
   - **Correlation id**: see [Correlation id and trace](#correlation-id-and-trace).

### Data
- `store.findRecord('workflowrun', run_id)` and `store.query('workflowrunstep', { query: '(Workflowrunstep.runId : <id>)', sort: 'Workflowrunstep.sequence', order: 'ASC', limit: -1 })`, as `Workflow::RunStepsBox` does today.
- The workflow (name, permissions) by `workflow_id`. A run whose `workflowId` isn't the route's `workflow_id` is a 404 (not a redirect).
- `workflowrun` attributes the model doesn't have yet and Gaia already sends: `eventName`, `traceparent`, `pins` (JSON text: workflowId → `{ id, number }`), `workflowVersionId`, `projectId`. The building issue adds them to `app/models/workflowrun.js`.
- Live: the polling of `Workflow::RunStepsBox` (every 5 s while `queued`, `running`, `waiting` or `compensating`). When `workflow.run.finished` for this run arrives through Hermes (aprom-5706's registration), reload at once and stop polling.

### Interactions
- Back and the workflow link: `app.workflow.page`. Breadcrumb "Runs": `app.workflow.runs`.
- Record link: the issue page. Sub-process links: the child's run page.
- Version link: the read-only version view; the editor opens with `?version=N`.
- Step expand/collapse: local state; the failed step opens by default; `?step=<step id>` in the URL opens that step and scrolls to it (so a link can point at one step).
- Retry from failed step: as the editor spec [Run detail](workflow.md#run-detail) specifies it (it moves from the panel's tools to the page head).

### Cancel run
- Shown on a `queued`, `running` or `waiting` run (not on `compensating`: the undo steps must finish), with `workflow.update` (the same key as Retry; the building issue confirms it against Gaia's `authorizeRecordUpdate` on `workflowrun` and maps it in `services/acl.js`). Hidden on a test run (they aren't stored).
- Click: [Confirm dialog](../../components/confirm-dialog.md) (`AppUi::Modal`, `@tone=danger`): "Cancel run <ref>? Steps still waiting are cancelled and nothing further runs. Steps that already ran aren't undone." Buttons Cancel run (danger) and Keep running.
- Confirm: `run.status = 'cancelled'; run.save()` (`PATCH /workflowrun/{id}`). The button shows its loading state; success: toast "Run cancelled", reload the run and its steps, the polling stops.
- A 409 (the run ended in the meantime) shows Gaia's message in an error toast and reloads the run; a 403 shows Gaia's message.

### Replay
Start a new run of the same workflow with the same trigger input (canvas doc §5, "replay with the same input"). Gaia has no replay action yet: the call below is the contract the building issue (aprom-5875) needs from Gaia; it is listed in [New](#new-needs-its-own-issue).
- Shown on a finished run (`completed`, `failed`, `cancelled`) that isn't a child run (`parentRunId` empty: replay the parent instead), with `workflow.update`.
- Click: confirm dialog (`AppUi::Modal`, not `@tone=danger`): title "Replay run <ref>?", body "A new run of <workflow> starts with the same input, on the active version (version N). Anything its steps send or create happens again." Buttons Replay (primary) and Cancel.
- Confirm: `store.createRecord('workflowrun', { workflowId, replayOf: <run id> }).save()` (`POST /workflowrun`). The Replay button in the dialog shows its loading state; a second click is ignored.
- 201: close the dialog, toast "Replay started", open the new run's page.
- **422 refusal** (the workflow changed incompatibly since the run, it is disabled, the record is gone, the chain budget refuses it): the dialog stays open, its body is replaced by an `AppUi::Callout` `@variant="danger"` titled "This run can't be replayed" with Gaia's message as the text, and the only button is Close. Gaia's message is shown as sent (it is the explanation, as Zapier gives one); the UI adds nothing.
- 403: Gaia's message in an error toast; the dialog closes.

### Step detail
The body of a step row's accordion section. It replaces today's stacked Inputs/Outputs blocks; nothing they show is dropped.
1. **Summary** (key–value list): Status (step status word), Port taken, Started and Duration, Attempts ("3 attempts", only when more than one), Error class (`AppUi::Tag`, labels as in the editor spec: "Retries used up", "Can't be retried", "Needs attention", "Timed out"), Waiting until (waiting steps).
2. **Error** (failed steps): the step's `error` as preformatted text in an `AppUi::Callout` `@variant="danger"`.
3a. **What was compared** (switch and filter steps with the `cases` / `conditions` Gaia records in the outputs; older runs show nothing): above Outputs, a compact list per switch case (case label, "matched" when it won) or for the filter. Each condition shows an icon and the words Held / Not held (never colour alone), the field, operator, expected and actual values. Below, the case taken (switch) or Passed / Stopped (filter).
3. **Inputs** and **Outputs**: preformatted JSON, wrapping anywhere. Each block over 20 lines is collapsed to 20 lines with "Show all (<n> lines)"; expanded, it has its own max height (a size token) and scrolls inside, never the page. Secure values arrive masked from Gaia (Integrations admin, secrets never leave Gaia); they are shown exactly as Gaia sends them. Prometheus has no way to reveal them and never tries.
4. **Attempts** (only when the step ran more than once and the user can read jobs, see below): an `AppUi::Timeline`, one entry per attempt from `jobattempt` (number, started, duration, error class tag, error), newest first.
5. **Deliveries** (steps that called an external system, for users who can read jobs and deliveries): an `AppUi::DataTable` (`@hideHeader` false, compact) of the step's `integrationdelivery` rows, newest first: Attempt, Operation, Outcome (`AppUi::Tag`: success / danger by `outcome`, with `businessOutcome` muted under it), HTTP status, Duration, Remote request id (monospaced, wraps anywhere), Time. A row expands (`AppUi::Accordion`) to the `responseExcerpt` (preformatted) and the `error`. No rows: the section is hidden. Load failure: "Couldn't load the deliveries" with Try again, inside the section only.

Data and visibility of 4 and 5: the step's jobs are `store.query('job', { query: '(Job.stepId : <step id>)' })`, their attempts `jobattempt` by `jobId`, and the deliveries `integrationdelivery` by `jobId` (Gaia: `Job.runId`, `Job.stepId`, `Integrationdelivery.jobId`). Gaia lets only system administrators read jobs (Runtime D-008). The sections load on first expand of the step, and only when the ACL service grants `job.read` and `integrationdelivery.read`; for everyone else they are absent (not an empty state). The issue asks for "workspace admins only": that needs Gaia to grant job and delivery reads to workspace admins for their workspaces' runs (see [New](#new-needs-its-own-issue)); until then the sections follow Gaia's ACL.

### Correlation id and trace
- **Correlation id** row in the Run box: the trace id, the second field of the run's W3C `traceparent` (`00-<trace id>-<span id>-<flags>`), monospaced, wrapping anywhere, with a copy button (`AppUi::Button` ghost, icon only `copy`, `aria-label` "Copy correlation id"; success toast "Correlation id copied"). Runs from before traceparent was stored (`traceparent` null) or a value that doesn't parse: "—" with the tooltip "Not recorded for this run".
- **Open trace** (operators only): a link button (`AppUi::Button` ghost, icon `external-link`, "Open trace") under the correlation id, opening the trace in Grafana in a new tab. The URL comes from a template in `config/environment.js` (`APP.traceUrl`, with `{traceId}` replaced, URL-encoded); with no template configured the button is hidden. Operators are the users Gaia lets read jobs (system administrators, Runtime D-008): the button shows when the ACL service grants `job.read`. Never shown on a run without a trace id.

### States
- Loaded: as above.
- Active (`queued`, `running`, `waiting`, `compensating`): the running step shows a spinner and "running"; Cancel shown (not while compensating); Replay hidden.
- Finished: Cancel hidden; Replay shown; Retry only on a failed run as the editor spec says.
- Failed: the run error callout above the steps; the failed step expanded.
- No steps: `AppUi::EmptyState` small "No steps recorded." (today's `runs.noSteps`).
- Loading: the route's skeleton: page head skeleton, a Steps box with three skeleton rows, a Run box with skeleton key–value rows.
- Not found (or another workflow's run): page empty state "This run doesn't exist or was deleted." with a link to the workflow's runs.
- Error: page empty state with Try again. Steps failing alone: the Steps box shows "Couldn't load the steps" with Try again; the Run box still shows.

### Edge cases
- Long ids, URLs, JSON values, error messages, workflow names and record subjects wrap anywhere; nothing scrolls the page sideways.
- A run of an older version: the Version row shows its number; the workflow link opens the current draft; the version link opens the version it ran on.
- A version that was deleted or isn't readable: "Version N" as text, no link.
- A run of a disabled workflow: Replay still shows; Gaia's 422 explains a refusal.
- Hundreds of steps (loops): steps render in sequence; loop children are separate runs (sub-process links), so the page stays one run's steps.
- Two people cancelling: the second gets the 409 path.

### Phone and tablet
- **1440px**: two columns, steps about two thirds, the Run box on the right.
- **≤860px (820px)**: one column. Order: page head, Run box, run error callout, Steps. Branch columns stack under their "Branch N" heading (editor spec). Head buttons stay on the right of the title while they fit, then wrap under it.
- **≤600px (390px)**: head buttons wrap under the title, full width, 44px tall, Cancel run last. The Deliveries table becomes cards (Attempt + Outcome on the first line, Operation and HTTP status next, the rest under). JSON, ids and the correlation id wrap anywhere; the copy button stays next to the id. The confirm dialogs take the bottom-sheet form of the modal ([Large modal and bottom sheet](../../components/large-modal-and-bottom-sheet.md)).

## Runs list
All runs of one workflow (the canvas doc's "per workflow" list).

### Regions
1. **Page head**: title "Runs", the workflow name as subtitle (link to the editor), back link to the editor. Breadcrumb Workflows / <workflow> / Runs.
2. **List box** (box primary, no padding):
   - top: `AppUi::ListToolbar` ([List toolbar and pager](../../components/list-toolbar-and-pager.md)) with an `AppUi::Segmented` status filter ([Segmented](../../components/segmented.md)): All · Active · Failed · Completed · Cancelled. Active is `queued`, `running`, `waiting` and `compensating`.
   - body: `AppUi::DataTable` ([Data table](../../components/data-table.md)): **Status** (run status badge), **Trigger** (catalog label, as on the run page), **Record** (issue key + subject link, or type and id), **Started** (relative, exact in tooltip; sortable, default newest first), **Duration** ("Running for 2m" while active), **Version** ("v3"). The row opens the run page (the Status cell is the link, so the row has one tab stop).
   - footer: `AppUi::Pager`, 20 per page.

### Data
- `store.query('workflowrun', { query: <filter>, sort: 'Workflowrun.startedAt', order: 'DESC', limit: 20, offset })` with `<filter>` = `(Workflowrun.workflowId : <id>)` and, for a status filter, `AND (Workflowrun.status CONTAINS <statuses>)`.
- `?status=active|failed|completed|cancelled` (absent = All) and `?page=` in the URL (`UrlState`), so a filtered list can be linked and survives reload. An unknown status value is treated as All.
- `?parent=<run id>` narrows the list to the child runs of one run (the editor spec's loop-over "View all"): `AND (Workflowrun.parentRunId : <id>)`, and the head shows "Child runs of Run <ref>" with a link back to that run.
- The issues of the page's records load in one query by id (`anyOf('Issue', 'id', ids)`), never per row.
- No live updates; a Refresh button (`AppUi::Button` ghost, icon `refresh`) in the toolbar reloads the page.

### Entry points
- The editor's recent runs (today `Workflow::RunsBox`): rows link to the run page; "View all runs" links here.
- The run page breadcrumb.
- The workflows list's Last run cell links to that run's page.

### States
- Loaded: as above.
- Loading: table skeleton rows (six columns).
- Empty, no runs at all: `AppUi::EmptyState` "No runs yet", "Runs appear here when the workflow's trigger fires." with a link button "Open the editor".
- Empty for a filter: "No <failed> runs." with **Show all runs** (clears the filter).
- Error: empty state with Try again.

### Phone and tablet
- 1440px: the table as above.
- ≤860px (820px): Version and Duration columns hide; the segmented filter wraps under the title of the box if it doesn't fit.
- ≤600px (390px): rows become cards: status badge + Started on the first line, Trigger, then Record (wraps), then "v3 · 2m 14s" muted. The segmented control scrolls inside its own row only if its options don't fit (never the page).

## Stuck runs
A workspace-level list of runs that need someone: failed and not retried, or waiting past their deadline (canvas doc §5 "Stuck and waiting").

### Regions
1. **Workspace tabs** ([Workspace](workspace.md)): a new tab **Stuck runs** after Agents, with the count of both lists as a badge when not zero. Route `app.workspace.runs`. Shown to users with `workspace.update` (the workspace's admins) who can read workflow runs.
2. **List box** (box danger, no padding, title "Stuck runs"):
   - top: `AppUi::ListToolbar` with `AppUi::Segmented`: **Failed** (default) · **Overdue**, each with its count.
   - body: `AppUi::DataTable`: **Status** (badge), **Workflow** (link to the editor), **Record** (link), **Project** (project badge), **Since** (Failed: `finishedAt`; Overdue: the step's deadline; relative with the exact time in the tooltip; default sort oldest first), **Reason** (Failed: the failed step's error-class tag and the first line of the run's `error`, wrapping; Overdue: "<step name> waiting since <date>"). A row "more" [Dropdown](../../components/dropdown.md): Open run, Retry from failed step (Failed only, same rules and confirm as on the run page), Cancel run (Overdue only, same confirm). Each action needs `workflow.update`; without it the menu has only Open run.
   - footer: `AppUi::Pager`, 20 per page.

### Data
- The workspace's project ids come with the workspace (as `routes/app/workspace/index.js` loads them).
- **Failed**: `store.query('workflowrun', { query: '(Workflowrun.status : failed) AND (Workflowrun.projectId CONTAINS <ids>)', sort: 'Workflowrun.finishedAt', order: 'ASC', limit: 20 })`. A failed run that was retried leaves `failed`, so it leaves this list by itself; a run that compensated stays failed and stays listed until someone cancels or replays it (see New for dismissing).
- **Overdue**: `store.query('workflowrunstep', { query: '(Workflowrunstep.status : waiting) AND (Workflowrunstep.deadline <: <now, ISO>)', sort: 'Workflowrunstep.deadline', order: 'ASC', limit: 20 })`, then their runs in one `anyOf('Workflowrun', 'id', runIds)` query, keeping the steps whose run is in the workspace's projects. A filter by project on the step query needs Gaia (see New); until then a page can show fewer than 20 rows.
- Runs stuck in the runtime itself (a job lease that expired, a timer that didn't fire) are in Gaia's `runtime_overdue` view, which only the observability service may read (Clock D-004). They are not in this list; they reach operators as alerts.
- `?view=failed|overdue` and `?page=` in the URL.

### States
- Loaded: as above.
- Loading: table skeleton rows.
- Empty: `AppUi::EmptyState` small, "Nothing stuck. Failed runs and runs waiting past their deadline show here." (per view: "No failed runs." / "No runs waiting past their deadline.").
- Error: empty state with Try again.
- No workflow read permission: the tab is hidden; the route answers with the app's 403 page.

### Phone and tablet
- 1440px: the table as above.
- ≤860px (820px): Project hides (the record key carries the project).
- ≤600px (390px): rows become cards: status badge + Since, Workflow, Record, Reason; the row menu stays on the right of the first line (44px tap).

## Run reference
Gaia's runs have no number. Until Gaia adds one (see New), a run is named "Run <the first 8 characters of its id>" (monospaced, "Run 3f9a1c2e") everywhere a run is named: page head, breadcrumb, the editor's sub-process links ("Run <ref> of <workflow>"), Stuck runs. When Gaia adds a number, it becomes "Run #<n>" in the same places.

## New components for approval
Design-system §13 R1 and §17: built from documented components, but new uses that need the reviewer's approval before their issues are built.

| # | What | Kind | Used by |
|---|---|---|---|
| 1 | Copy button for a value: `AppUi::Button` ghost icon-only `copy` next to a monospaced value, success toast | new composition (no copy pattern exists outside the toast's `reference`) | correlation id |
| 2 | Step detail layout: key–value summary, error callout, collapsible JSON blocks with "Show all", Attempts timeline, Deliveries table inside an `AppUi::Accordion` section | new layout of documented parts (extends `Workflow::RunStepsBox`) | run page |
| 3 | Refusal inside a confirm dialog: the body replaced by a danger `AppUi::Callout`, only Close left | new state of the documented [Confirm dialog](../../components/confirm-dialog.md) | Replay |
| 4 | `AppUi::Segmented` as a list's status filter inside `AppUi::ListToolbar` | new use of a documented component (today it switches views) | runs list, stuck runs |
| 5 | A count badge on an `AppUi::Tabs` tab | variant of a documented component | Stuck runs tab |
| 6 | The run status badge from the editor spec (its #7) | already listed there | every run surface |

## Change from today
- The run panel under the editor (`Workflow::RunsBox` + `Workflow::RunStepsBox`) becomes this page; the editor keeps a recent-runs box whose rows link here, with "View all runs".
- The Log region and its Download button of the earlier revision of this spec are dropped: Gaia stores no run log; the step detail (inputs, outputs, errors, attempts, deliveries) and the trace cover it.
- "Re-run" becomes **Replay** (same input, new run) and **Retry from failed step** (same run, from aprom-5728).
- The "Test run" label is dropped: test runs aren't stored, so they never open here.
- Steps keep inputs, outputs, port and errors (must not be dropped) and gain attempts, error classes and deliveries.

## New (needs its own issue)
- The run page with Cancel, the pinned version and the correlation id (with copy): aprom-5871.
- The runs list with the status filter: aprom-5872.
- Step detail with attempts and deliveries: aprom-5874. Gaia: job and delivery reads for workspace admins on their workspaces' runs (today system administrators only), if the reviewer keeps "workspace admins" (no A Gaia issue yet).
- Replay: aprom-5875. Gaia: a replay action on `workflowrun` (proposed `POST /workflowrun` with `replayOf`, 201 with the new run, 422 with the reason) — no A Gaia issue yet.
- Open trace for operators, with the `APP.traceUrl` setting: aprom-5876.
- Stuck runs tab and page: aprom-5878. Gaia: filtering `workflowrunstep` by its run's project, and a way to dismiss a failed run that won't be retried (no A Gaia issue yet).
- A run number on `workflowrun` (Gaia), replacing the id-based reference.
- A non-blocking notice when a run that touched the open record fails (canvas doc §3 "Failures"): no issue yet.
