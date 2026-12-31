/* global server */
import { click, currentURL, fillIn, visit, waitFor } from '@ember/test-helpers';
import steps from '../steps';
import { chooseOption } from 'prometheus/tests/helpers/select';

const NODE = kind => `[data-workflow-node][data-node-kind="${kind}"]`;

export const given = function () {
    return [
        {
            "The workflow $id has runs: $spec": () => async function (id, spec) {
                let started = 0;
                spec.split(',').forEach(part => {
                    let [count, status] = part.trim().split(' ');
                    for (let index = 0; index < Number(count); index++) {
                        started++;
                        server.create('workflowrun', {
                            workflowId: String(id), entityId: '5', status, workflowVersion: 1, eventName: 'issue.created',
                            startedAt: `2026-12-25 10:${String(started).padStart(2, '0')}:00`
                        });
                    }
                });
            }
        },
        {
            "The first run of the workflow $id has $count child runs": () => async function (id, count) {
                let parent = server.schema.workflowruns.where({ workflowId: String(id) }).models[0];
                for (let index = 0; index < Number(count); index++) {
                    server.create('workflowrun', {
                        workflowId: String(id), entityId: '5', status: 'completed', parentRunId: String(parent.id),
                        startedAt: `2026-12-25 11:0${index}:00`
                    });
                }
            }
        },
        {
            "The workflow $id has a run that took the $kind step": () => async function (id, kind) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id), kind });
                let run = server.create('workflowrun', { workflowId: String(id), entityId: '5' });
                server.create('workflowrunstep', { runId: run.id, nodeId: String(node.id), sequence: 1, kind, category: 'trigger', port: 'next' });
            }
        },
        {
            "The workflow $id has a running run with trace $trace pinned to version $version": () => async function (id, trace, version) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id) });
                let run = server.create('workflowrun', {
                    workflowId: String(id), entityId: '5', status: 'running', workflowVersion: Number(version),
                    eventName: 'issue.created', traceparent: `00-${trace}-00f067aa0ba902b7-01`, startedAt: '2026-12-25 10:00:00'
                });
                server.create('workflowrunstep', { runId: run.id, nodeId: String(node.id), sequence: 1, kind: 'issue.created', category: 'trigger', status: 'running' });
            }
        },
        {
            "The workflow $id has a run with trigger inputs $inputs as $form": () => async function (id, inputs, form) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id) });
                let run = server.create('workflowrun', {
                    workflowId: String(id), entityId: '5', status: 'completed', eventName: 'issue.created',
                    inputs: form === 'text' ? inputs : JSON.parse(inputs)
                });
                server.create('workflowrunstep', { runId: run.id, nodeId: String(node.id), sequence: 1, kind: 'issue.created', category: 'trigger', status: 'completed' });
            }
        },
        {
            "The workflow $id has a run whose switch took default": () => async function (id) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id) });
                let run = server.create('workflowrun', { workflowId: String(id), entityId: '5', status: 'completed', eventName: 'issue.created' });
                server.create('workflowrunstep', {
                    runId: run.id, nodeId: String(node.id), sequence: 1, kind: 'switch', category: 'logic', status: 'completed', port: 'default',
                    outputs: {
                        cases: [{ port: 'prom', label: 'Prometheus', matched: false, conditions: [
                            { field: 'event.issue.project', operator: 'equals', expected: 'Prometheus', actual: 'Gaia', held: false }
                        ] }],
                        port: 'default'
                    }
                });
            }
        },
        {
            "There is another workflow named $name": () => async function (name) {
                server.create('workflow', { name, status: 'Draft' });
            }
        },
        {
            "The workflow $id has a run that split into two branches": () => async function (id) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id) });
                let run = server.create('workflowrun', { workflowId: String(id), entityId: '5', status: 'completed' });
                [
                    [1, 't1', 'issue.created'], [2, 't2', 'issue.created'], [3, 't3', 'issue.created'], [4, 't1', 'issue.created']
                ].forEach(([sequence, tokenId, kind]) => {
                    server.create('workflowrunstep', { runId: run.id, nodeId: String(node.id), sequence, tokenId, kind, category: 'trigger' });
                });
            }
        },
        {
            "The workflow $id has a completed run": () => async function (id) {
                server.create('workflowrun', { workflowId: String(id), entityId: '5', status: 'completed', eventName: 'issue.created' });
            }
        },
        {
            "The workflow $id is disabled": () => async function (id) {
                server.schema.workflows.find(String(id)).update({ status: 'Disabled' });
            }
        },
        {
            "The workflow $id has a failed run whose step ran $count times": () => async function (id, count) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id) });
                let run = server.create('workflowrun', { workflowId: String(id), entityId: '5', status: 'failed' });
                server.create('workflowrunstep', {
                    runId: run.id, nodeId: String(node.id), sequence: 1, tokenId: 't1', kind: 'issue.created', category: 'trigger',
                    status: 'failed', attempts: Number(count), error: 'Mail refused', errorClass: 'permanent'
                });
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User toggles the trigger data": () => async function () {
                await click('[data-toggle-trigger-data]');
            }
        },
        {
            "User toggles the first step of the run": () => async function () {
                await click('[data-step-toggle]');
            }
        },
        {
            "User filters the runs by $label": (assert) => async function (label) {
                let option = [...document.querySelectorAll('[data-runs-filter] [role="radio"]')].find(element => element.textContent.trim() === label);
                await click(option);
                assert.ok(true, `User filters by ${label}`);
            }
        },
        {
            "User shows all runs": (assert) => async function () {
                await click('[data-runs-empty-filtered] button');
                assert.ok(true, 'User shows all runs');
            }
        },
        {
            "User clicks View all runs": (assert) => async function () {
                await click('[data-view-all-runs]');
                assert.ok(true, 'User opens the runs list');
            }
        },
        {
            "User clicks Runs on the workflow editor": (assert) => async function () {
                await click('[data-workflow-runs]');
                assert.ok(true, 'User opens the runs');
            }
        },
        {
            "User opens the run page of the workflow $id": (assert) => async function (id) {
                let run = server.schema.workflowruns.where({ workflowId: String(id) }).models[0];
                await visit(`/app/workflow/${id}/run/${run.id}`);
                assert.ok(true, 'User opens the run page');
            }
        },
        {
            "User opens the run page of the workflow $id under the other workflow": (assert) => async function (id) {
                let run = server.schema.workflowruns.where({ workflowId: String(id) }).models[0];
                let other = server.schema.workflows.all().models.find(workflow => String(workflow.id) !== String(id));
                await visit(`/app/workflow/${other.id}/run/${run.id}`);
                assert.ok(true, 'User opens the run under another workflow');
            }
        },
        {
            "User cancels the run": (assert) => async function () {
                await click('[data-cancel-run]');
                await click('[data-test-confirm-prompt] [data-btn="save"]');
                assert.ok(true, 'User cancels the run');
            }
        },
        {
            "User replays the run": (assert) => async function () {
                await click('[data-replay-run]');
                await click('[data-test-replay-dialog] [data-btn="save"]');
                assert.ok(true, 'User replays the run');
            }
        },
        {
            "User picks the first run in the list": (assert) => async function () {
                await click('[data-run]');
                assert.ok(true, 'User selects the run');
            }
        },
        {
            "User retries the run from the failed step": (assert) => async function () {
                await click('[data-retry-run]');
                await click('[data-test-confirm-prompt] [data-btn="save"]');
                assert.ok(true, 'User retries the run');
            }
        },
        {
            "User clicks Dry run on the workflow editor": (assert) => async function () {
                await click('[data-workflow-dry-run]');
                assert.ok(true, 'User opens the dry run');
            }
        },
        {
            "User dry runs the workflow for the milestone $name": (assert) => async function (name) {
                await chooseOption('[data-field="workflowdryrun.milestone"]', name);
                await click('[data-run-dry-run]');
                await waitFor('[data-dry-run-trace]', { timeout: 8000 });
                assert.ok(true, 'User dry runs the workflow for a milestone');
            }
        },
        {
            "User dry runs the workflow for the record $id": (assert) => async function (id) {
                await fillIn('[data-field="workflowdryrun.entityId"] input', id);
                await click('[data-run-dry-run]');
                await waitFor('[data-dry-run-trace]', { timeout: 8000 });
                assert.ok(true, 'User dry runs the workflow');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The runs list shows $count runs": (assert) => async function (count) {
                await waitFor('[data-runs-table] [data-run]');
                assert.dom('[data-runs-table] [data-run]').exists({ count: Number(count) });
            }
        },
        {
            "The runs URL has the status $status": (assert) => async function (status) {
                assert.ok(currentURL().includes(`status=${status}`), `URL has status=${status}`);
            }
        },
        {
            "The runs list is empty for the filter": (assert) => async function () {
                await waitFor('[data-runs-empty-filtered]');
                assert.dom('[data-runs-empty-filtered]').exists();
            }
        },
        {
            "The runs list is empty": (assert) => async function () {
                await waitFor('[data-runs-empty]');
                assert.dom('[data-runs-empty]').exists();
            }
        },
        {
            "The runs list names the parent run": (assert) => async function () {
                assert.dom('[data-runs-parent]').exists();
            }
        },
        {
            "The dry run was posted for the milestone $name": (assert) => async function (name) {
                let milestone = server.schema.milestones.findBy({ name });
                let run = server.schema.workflowdryruns.all().models.pop();
                assert.equal(run.source, 'draft');
                assert.equal(run.sample.entityType, 'Milestone');
                assert.equal(String(run.sample.entityId), String(milestone.id));
            }
        },
        {
            "The dry run trace shows $count step": (assert) => async function (count) {
                assert.dom('[data-dry-run-trace] [data-dry-run-step]').exists({ count: Number(count) });
            }
        },
        {
            "The dry run shows the request of the connector step": (assert) => async function () {
                let rows = document.querySelectorAll('[data-dry-run-step] strong');
                await click(rows[rows.length - 1]);
                assert.dom('[data-dry-run-request]').includesText('https://slack.com/api/chat.postMessage');
            }
        },
        {
            "The dry run egress lists $count request": (assert) => async function (count) {
                assert.dom('[data-dry-run-egress-request]').exists({ count: Number(count) });
                assert.dom('[data-dry-run-egress]').includesText('body.text');
                assert.dom('[data-dry-run-cost-total]').exists();
                assert.dom('[data-dry-run-step-cost]').exists();
            }
        },
        {
            "The dry run egress is empty": (assert) => async function () {
                assert.dom('[data-dry-run-egress-empty]').exists();
            }
        },
        {
            "The dry run source is $label": (assert) => async function (label) {
                assert.dom('[data-field="workflowdryrun.source"]').includesText(label);
            }
        },
        {
            "The canvas marks the step $kind as ran": (assert) => async function (kind) {
                assert.dom(`${NODE(kind)}.workflow-node--ran`).exists();
            }
        },
        {
            "The trigger data is collapsed": (assert) => async function () {
                assert.dom('[data-run-trigger-data]').exists();
                assert.dom('[data-run-trigger-tree]').doesNotExist();
            }
        },
        {
            "The trigger data shows $text": (assert) => async function (text) {
                assert.dom('[data-run-trigger-tree]').includesText(text);
            }
        },
        {
            "The step shows that $field was $actual but expected $expected and did not hold": (assert) => async function (field, actual, expected) {
                assert.dom('[data-comparison-condition][data-held="false"]').includesText(field).includesText('Not held');
                assert.dom('[data-comparison-actual]').hasText(actual);
                assert.dom('[data-comparison-expected]').hasText(expected);
                assert.dom('[data-comparison-result]').includesText('default');
            }
        },
        {
            "The run page is open": (assert) => async function () {
                assert.dom('[data-test-workflow-run-page] [data-run-facts]').exists();
            }
        },
        {
            "The run offers a replay": (assert) => async function () {
                assert.dom('[data-replay-run]').exists();
            }
        },
        {
            "The run offers no replay": (assert) => async function () {
                assert.dom('[data-replay-run]').doesNotExist();
            }
        },
        {
            "The run page shows a replay of the first run": (assert) => async function () {
                assert.dom('[data-run-replay-of]').exists();
                assert.strictEqual(server.schema.workflowruns.all().models.length, 2);
            }
        },
        {
            "The replay is refused with the reason $reason": (assert) => async function (reason) {
                assert.dom('[data-replay-refusal]').includesText(reason);
                assert.dom('[data-test-replay-dialog] [data-btn="save"]').doesNotExist();
            }
        },
        {
            "The run offers a cancel": (assert) => async function () {
                assert.dom('[data-cancel-run]').exists();
            }
        },
        {
            "The run offers no cancel": (assert) => async function () {
                assert.dom('[data-cancel-run]').doesNotExist();
            }
        },
        {
            "The correlation id is $id": (assert) => async function (id) {
                assert.dom('[data-run-trace-id]').hasText(id);
                assert.dom('[data-copy-correlation-id]').exists();
            }
        },
        {
            "The run offers to open its trace in Grafana": (assert) => async function () {
                assert.dom('[data-open-trace]').exists();
                assert.dom('[data-open-trace]').hasAttribute('href', /^http:\/\/grafana\.test\/explore\?left=.*4bf92f3577b34da6a3ce929d0e0e4736/);
            }
        },
        {
            "The run does not offer to open its trace": (assert) => async function () {
                assert.dom('[data-open-trace]').doesNotExist();
            }
        },
        {
            "The run has no correlation id": (assert) => async function () {
                assert.dom('[data-run-trace-id]').doesNotExist();
                assert.dom('[data-run-no-trace]').exists();
            }
        },
        {
            "The run version links to version $number": (assert) => async function (number) {
                assert.dom('[data-run-version-link]').hasText(`Version ${number}`);
                assert.ok(document.querySelector('[data-run-version-link]').getAttribute('href').includes(`version=${number}`));
            }
        },
        {
            "The run is not found": (assert) => async function () {
                assert.dom('[data-run-not-found]').exists();
            }
        },
        {
            "The run shows $count branches side by side": (assert) => async function (count) {
                assert.dom('[data-run-branch]').exists({ count: Number(count) });
            }
        },
        {
            "The failed step shows the error class $label": (assert) => async function (label) {
                assert.dom('[data-step-error-class]').hasText(label);
            }
        },
        {
            "The run status shows $label": (assert) => async function (label) {
                assert.dom('[data-run-status]').hasText(label);
            }
        },
        {
            "The run offers no retry": (assert) => async function () {
                assert.dom('[data-retry-run]').doesNotExist();
            }
        },
        {
            "The step shows $text attempts": (assert) => async function (text) {
                assert.dom('[data-step-attempts]').hasText(`${text} attempts`);
            }
        },
        {
            "The run shows $count step": (assert) => async function (count) {
                assert.dom('[data-run-step]').exists({ count: Number(count) });
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
