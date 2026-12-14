/* global server */
import { click, fillIn } from '@ember/test-helpers';
import steps from '../steps';
import { chooseOption } from 'prometheus/tests/helpers/select';

const NODE = kind => `[data-workflow-node][data-node-kind="${kind}"]`;

export const given = function () {
    return [
        {
            "The workflow $id has a run that took the $kind step": () => async function (id, kind) {
                let node = server.schema.workflownodes.findBy({ workflowId: String(id), kind });
                let run = server.create('workflowrun', { workflowId: String(id), entityId: '5' });
                server.create('workflowrunstep', { runId: run.id, nodeId: String(node.id), sequence: 1, kind, category: 'trigger', port: 'next' });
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
            "User clicks Runs on the workflow editor": (assert) => async function () {
                await click('[data-workflow-runs]');
                assert.ok(true, 'User opens the runs');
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
            "User clicks Test run on the workflow editor": (assert) => async function () {
                await click('[data-workflow-test-run]');
                assert.ok(true, 'User opens the test run');
            }
        },
        {
            "User test runs the workflow for the milestone $name": (assert) => async function (name) {
                await chooseOption('[data-field="workflowrun.milestone"]', name);
                await click('[data-run-test]');
                assert.ok(true, 'User test runs the workflow for a milestone');
            }
        },
        {
            "User test runs the workflow for the record $id": (assert) => async function (id) {
                await fillIn('[data-field="workflowrun.entityId"] input', id);
                await click('[data-run-test]');
                assert.ok(true, 'User test runs the workflow');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The test run was posted for the milestone $name": (assert) => async function (name) {
                let milestone = server.schema.milestones.findBy({ name });
                let run = server.schema.workflowruns.all().models.pop();
                assert.equal(run.entityType, 'Milestone');
                assert.equal(String(run.entityId), String(milestone.id));
            }
        },
        {
            "The canvas marks the step $kind as ran": (assert) => async function (kind) {
                assert.dom(`${NODE(kind)}.workflow-node--ran`).exists();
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
