/* global server */
import { click, currentURL, fillIn, find, findAll, triggerEvent } from '@ember/test-helpers';
import { Response } from 'miragejs';
import steps from '../steps';
import { chooseOption } from 'prometheus/tests/helpers/select';
import { draftSnapshot } from 'prometheus/utils/workflow/snapshot';

const CONFIG = name => `[data-field="workflownode.config.${name}"]`;

const NODE = kind => `[data-workflow-node][data-node-kind="${kind}"]`;

function nodeKinds(workflowId) {
    return server.schema.workflownodes.where({ workflowId: String(workflowId) }).models;
}

export const given = function () {
    return [
        {
            "The $status workflow $name starts with an issue.created trigger": () => async function (status, name) {
                let workflow = server.create('workflow', { name, status });
                server.create('workflownode', { workflowId: workflow.id, category: 'trigger', kind: 'issue.created' });
            }
        },
        {
            "The $status workflow $name starts with a milestone.completed trigger": () => async function (status, name) {
                let workflow = server.create('workflow', { name, status });
                server.create('workflownode', { workflowId: workflow.id, category: 'trigger', kind: 'milestone.completed' });
            }
        },
        {
            "There is a milestone named $name": () => async function (name) {
                server.create('milestone', { name });
            }
        },
        {
            "There is an agent named $name": () => async function (name) {
                server.create('agent', { name });
            }
        },
        {
            "The agent $name takes $turns turns": () => async function (name, turns) {
                server.schema.agents.findBy({ name }).update({ maxTurns: Number(turns) });
            }
        },
        {
            "The workflow $id is published as version $number": () => async function (id, number) {
                let nodes = server.schema.workflownodes.where({ workflowId: String(id) }).models;
                let edges = server.schema.workflowedges.where({ workflowId: String(id) }).models;
                server.create('workflowversion', { workflowId: String(id), number: Number(number), graph: draftSnapshot(nodes, edges) });
                server.schema.workflows.find(id).update({ status: 'Active', version: Number(number) });
            }
        },
        {
            "Gaia refuses to publish with $message": () => async function (message) {
                server.post('/workflowversion', () => new Response(422, {}, { status: 'ERROR', messages: [message] }));
            }
        },
        {
            "Gaia refuses new steps with $message": () => async function (message) {
                server.post('/workflownode', () => new Response(422, {}, { status: 'ERROR', messages: [message] }));
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User adds a $kind step from the palette": (assert) => async function (kind) {
                await click(`[data-palette-kind="${kind}"]`);
                assert.ok(true, `User adds a ${kind} step`);
            }
        },
        {
            "User connects the $port port of the $from step to the $to step": (assert) => async function (port, from, to) {
                await triggerEvent(`${NODE(from)} [data-output-port="${port}"]`, 'pointerdown', { button: 0 });
                await triggerEvent('[data-canvas-viewport]', 'pointerup', { button: 0 });
                await click(`${NODE(to)} [data-input-port]`);
                assert.ok(true, `User connects ${from} ${port} to ${to}`);
            }
        },
        {
            "User selects the connection from the $port port": (assert) => async function (port) {
                await click(`[data-edge-port="${port}"]`);
                assert.ok(true, 'User selects the connection');
            }
        },
        {
            "User removes the selected connection": (assert) => async function () {
                await click('[data-remove-edge]');
                assert.ok(true, 'User removes the connection');
            }
        },
        {
            "User enters $name in the workflow name": (assert) => async function (name) {
                await fillIn('[data-field="workflow.name"] input', name);
                assert.ok(true, 'User enters the workflow name');
            }
        },
        {
            "User adds the condition $field $operator $value": (assert) => async function (field, operator, value) {
                await click('[data-add-condition]');
                await chooseOption('[data-condition="0"] [data-field="workflownode.condition.field"]', field);
                await chooseOption('[data-condition="0"] [data-field="workflownode.condition.operator"]', operator);
                await fillIn('[data-condition="0"] [data-field="workflownode.condition.value"] input', value);
                assert.ok(true, 'User adds a condition');
            }
        },
        {
            "User picks $label as the $setting": (assert) => async function (label, setting) {
                await chooseOption(CONFIG(setting), label);
                assert.ok(true, `User picks the ${setting}`);
            }
        },
        {
            "User types $text in the $setting setting": (assert) => async function (text, setting) {
                await fillIn(`${CONFIG(setting)} input, ${CONFIG(setting)} textarea`, text);
                assert.ok(true, `User enters the ${setting}`);
            }
        },
        {
            "User inserts $path into the $setting": (assert) => async function (path, setting) {
                await chooseOption(CONFIG(`${setting}.expression`), path);
                assert.ok(true, `User inserts ${path}`);
            }
        },
        {
            "User adds the case $key": (assert) => async function (key) {
                await click('[data-add-case]');
                await fillIn('[data-case="0"] [data-field="workflownode.case.key"] input', key);
                assert.ok(true, 'User adds a case');
            }
        },
        {
            "User applies the step": (assert) => async function () {
                await click('[data-apply-step]');
                assert.ok(true, 'User applies the step');
            }
        },
        {
            "User publishes the workflow": (assert) => async function () {
                await click('[data-workflow-publish]');
                assert.ok(true, 'User publishes the workflow');
            }
        },
        {
            "User switches on triggers from other workflows": (assert) => async function () {
                await click('[data-field="workflow.allowWorkflowTriggers"] input');
                assert.ok(true, 'User switches on triggers from other workflows');
            }
        },
        {
            "User enters $limit in the self-trigger limit": (assert) => async function (limit) {
                await fillIn('[data-field="workflow.selfTriggerLimit"] input', limit);
                assert.ok(true, 'User enters the self-trigger limit');
            }
        },
        {
            "User saves the workflow": (assert) => async function () {
                await click('[data-workflow-save]');
                assert.ok(true, 'User saves the workflow');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The workflow $id allows workflow triggers and has the limit $limit": (assert) => async function (id, limit) {
                let workflow = server.schema.workflows.find(id);
                assert.strictEqual(workflow.allowWorkflowTriggers, true);
                assert.strictEqual(Number(workflow.selfTriggerLimit), Number(limit));
            }
        },
        {
            "The workflow $id has the steps $kinds": (assert) => async function (id, kinds) {
                assert.deepEqual(nodeKinds(id).map(node => node.kind), kinds.split(', '));
            }
        },
        {
            "The workflow $id has the connections $connections": (assert) => async function (id, connections) {
                let kindOf = new Map(nodeKinds(id).map(node => [String(node.id), node.kind]));
                let edges = server.schema.workflowedges.where({ workflowId: String(id) }).models
                    .map(edge => `${kindOf.get(String(edge.fromNodeId))} ${edge.fromPort} ${kindOf.get(String(edge.toNodeId))}`);
                assert.deepEqual(edges, connections.split(', '));
            }
        },
        {
            "The workflow $id has no connections": (assert) => async function (id) {
                assert.strictEqual(server.schema.workflowedges.where({ workflowId: String(id) }).models.length, 0);
            }
        },
        {
            "The canvas shows the steps $kinds": (assert) => async function (kinds) {
                assert.deepEqual(findAll('[data-workflow-node]').map(node => node.dataset.nodeKind), kinds.split(', '));
            }
        },
        {
            "The workflow $id is at version $number and $status": (assert) => async function (id, number, status) {
                let workflow = server.schema.workflows.find(id);
                assert.strictEqual(workflow.version, Number(number));
                assert.strictEqual(workflow.status, status);
            }
        },
        {
            "The status label reads $text": (assert) => async function (text) {
                assert.dom('[data-workflow-status]').hasText(text);
            }
        },
        {
            "Publish is disabled": (assert) => async function () {
                assert.dom('[data-workflow-publish]').isDisabled();
            }
        },
        {
            "Publish is enabled": (assert) => async function () {
                assert.dom('[data-workflow-publish]').isNotDisabled();
            }
        },
        {
            "The unpublished changes marker is shown": (assert) => async function () {
                assert.dom('[data-workflow-unpublished]').exists();
            }
        },
        {
            "The publish refusal shows $message": (assert) => async function (message) {
                assert.dom('[data-workflow-publish-errors]').includesText(message);
            }
        },
        {
            "The canvas says the steps are locked": (assert) => async function () {
                assert.dom('[data-graph-locked]').exists();
            }
        },
        {
            "The workflow $name is saved as a Draft": (assert) => async function (name) {
                let workflow = server.schema.workflows.findBy({ name });
                assert.ok(workflow, 'the workflow exists');
                assert.strictEqual(workflow.status, 'Draft');
            }
        },
        {
            "The $kind step shows the message $message": (assert) => async function (kind, message) {
                assert.dom(`${NODE(kind)}.workflow-node--error`).exists();
                assert.dom('[data-node-errors]').hasText(message);
            }
        },
        {
            "The $setting setting shows $value": (assert) => async function (setting, value) {
                assert.equal(find(`${CONFIG(setting)} input`).value, value);
            }
        },
        {
            "The $setting setting shows the message $message": (assert) => async function (setting, message) {
                assert.dom(`${CONFIG(setting)} [data-field-text="message"]`).hasText(message);
            }
        },
        {
            "The $setting setting is empty": (assert) => async function (setting) {
                assert.equal(find(`${CONFIG(setting)} input`).value, '');
            }
        },
        {
            "The $kind step of workflow $id has the config $json": (assert) => async function (kind, id, json) {
                let node = nodeKinds(id).find(record => record.kind === kind);
                assert.ok(node, `the ${kind} step is saved`);
                assert.deepEqual(JSON.parse(node.config || '{}'), JSON.parse(json));
            }
        },
        {
            "The step shows the outputs $ports": (assert) => async function (ports) {
                assert.deepEqual(findAll('[data-step-output]').map(port => port.dataset.stepOutput), ports.split(', '));
            }
        },
        {
            "No workflow is saved": (assert) => async function () {
                assert.strictEqual(server.schema.workflows.all().length, 0);
            }
        },
        {
            "User is on the page of workflow $id": (assert) => async function (id) {
                assert.strictEqual(currentURL(), `/app/workflow/${id}`);
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
