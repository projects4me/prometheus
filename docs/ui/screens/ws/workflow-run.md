# Workflow run

> **Phase 4 spec, in force.** Canvas artboard `WorkflowRun`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | **NEW route**. No run route exists today: runs open as a panel under the editor on `app.workflow.page`. Proposed: `app.workflow.run` (`/app/workflow/:workflow_id/run/:run_id`); the route name is for the issue to settle, and it must be added to `services/acl.js` `routeMaps`. |
| Today | none as a page. The content exists inside `app/templates/app/workflow/page.hbs`: `Workflow::RunsBox` (run list: started, record, status) and `Workflow::RunStepsBox` (steps with kind, status, port, error, inputs and outputs) |
| Page pattern | detail |
| Change | new screen (from existing parts) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/workflow-run-desktop.png) | ![Phone](img/workflow-run-phone.png) |

## Purpose
Follow one run of a workflow: which steps ran, how long each took, what each step got and returned, why it failed, and cancel or re-run it.

## Regions
1. **Page head**: "Run #<n>" as `h1`, the workflow name as subtitle, back link to the workflow editor; on the right **Cancel run** (danger) and **Re-run**. Breadcrumb Workflows / <workflow> / Run #<n>.
2. **Steps** ([Box](../../components/box.md) primary, no padding, main column): `AppUi::Timeline` ([Key–value list, timeline](../../components/key-value-list-timeline-accordion-milestone.md)), one entry per step in sequence: done/running icon, step kind (`kind-label`), a one-line result, duration (`durationMs`) or "running". Each entry expands ([Accordion](../../components/key-value-list-timeline-accordion-milestone.md) → `AppUi::Accordion`) to show the port taken, the error, and Inputs and Outputs as preformatted JSON, which is what `Workflow::RunStepsBox` shows today.
3. **Log** (default variant, main column): monospaced, wrapping text with a Download button in the header. See New.
4. **Run** (primary, side column): `.kv` Status (`AppUi::StatusLabel`), Workflow (link to the editor), Record (`entityType` + `entityId`, linking to the issue when it is one), Started (`startedAt`), Duration (`finishedAt − startedAt`, or "running"), Agent (`AppUi::UserChip`, when a `run_agent` step ran), Version (`workflowVersion`), and a "Test run" label when `test` is true.

## Data
- `store.findRecord('workflowrun', run_id)` and `store.query('workflowrunstep', { query: '(Workflowrunstep.runId : <id>)', sort: 'Workflowrunstep.sequence', order: 'ASC', limit: -1 })`. A test run carries its steps on the record (`steps` attribute) instead.
- The workflow (name) by `workflowId`; the agent from the `run_agent` step's inputs.
- Live: none today. A running run should refresh; until a Hermes event exists, poll every few seconds while status is running and stop when it ends. A live event needs Gaia `EventNames.php` and Hermes `names.js` changes (New).

## Interactions
- Back: `app.workflow.page`.
- Workflow link: editor; record link: the issue page.
- Cancel run: [Confirm dialog](../../components/confirm-dialog.md), then cancels. New.
- Re-run: starts a new run on the same record and opens it. New.
- Download log: saves the log text. New.
- Step expand/collapse: local state; the failed step opens by default.

## States
- Loaded: as above.
- Running: status label "In progress", the current step shows a spinner and "running"; Cancel enabled.
- Finished: Cancel hidden; Re-run enabled.
- Failed: run error shown in a danger [Callout](../../components/callout-and-alert.md) above the steps (today's `@error`), failed step expanded.
- No steps: "No steps recorded." (today's `runs.noSteps`).
- Loading: skeleton timeline; not found: 404; error: empty state with Retry.

## Phone and tablet
- ≤860px: one column; the Run box comes first, then Steps, then Log.
- ≤600px: head buttons wrap under the title, full width; JSON and log wrap anywhere, never scroll the page sideways.

## Edge cases
- Long URLs, ids and JSON values wrap anywhere.
- Very large inputs/outputs: collapsed by default, shown in a box with its own max height and scroll.
- A run of an older workflow version: show the version; the workflow link still opens the current editor.

## Change from today
- Today the runs list (`Workflow::RunsBox`) and the selected run's steps (`Workflow::RunStepsBox`) show in a panel under the editor after clicking Runs. They become this page; the editor shows the last three runs and links here.
- Steps change from stacked headings with JSON blocks to a timeline with expandable details. Inputs, outputs, port and errors stay (they must not be dropped).

## New (needs its own issue)
- The route and page itself (route, ACL map entry, Mirage handler, acceptance test).
- A full runs list page behind "View all runs" (today's `Workflow::RunsBox` content): either this route's parent or a filter on the workflow page.
- Run log text: no log field on `workflowrun` / `workflowrunstep` today.
- Cancel run and Re-run: no Gaia action for either today.
- Live run updates through Hermes.
- Branches side by side, waits with their deadlines, error classes, the Compensating status, sub-process links and Retry from failed step: specified in the editor spec's [Run detail](workflow.md#run-detail). aprom-5728 builds them in `Workflow::RunStepsBox`; this page takes them over when it is built.
