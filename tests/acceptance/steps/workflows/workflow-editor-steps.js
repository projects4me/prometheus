/* global server */
import { click, currentURL, fillIn, find, findAll, triggerEvent } from '@ember/test-helpers';
import { Response } from 'miragejs';
import steps from '../steps';
import { chooseOption, findSelectOption, openSelect } from 'prometheus/tests/helpers/select';
import { draftSnapshot } from 'prometheus/utils/workflow/snapshot';

const TEAM_WORKSPACE = '3f2c9a7e-5b1d-4e8a-9c46-1d7b2a8e4f10';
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
            "The workflow $id has a connector step after the trigger": () => async function (id) {
                let trigger = server.schema.workflownodes.findBy({ workflowId: String(id), category: 'trigger' });
                let step = server.create('workflownode', { workflowId: String(id), category: 'action', kind: 'connector' });
                server.create('workflowedge', { workflowId: String(id), fromNodeId: String(trigger.id), toNodeId: String(step.id), fromPort: 'next' });
            }
        },
        {
            "The $kind workflow $name has a connection $connection of the GitHub connector": () => async function (kind, name, connection) {
                let workspace = server.create('workspace', { id: TEAM_WORKSPACE, name: 'Team', shortCode: 'TEAM' });
                let workflow = server.create('workflow', { name, status: 'Draft', kind, workspaceId: workspace.id });
                server.create('workflownode', { workflowId: workflow.id, category: 'trigger', kind: 'issue.created' });
                server.create('integrationconnector', { key: 'github', name: 'GitHub', version: '1' });
                server.create('integrationconnection', { workspaceId: workspace.id, name: connection });
            }
        },
        {
            "The $kind workflow $name has a connection $connection of the Jira connector": () => async function (kind, name, connection) {
                let workspace = server.create('workspace', { id: TEAM_WORKSPACE, name: 'Team', shortCode: 'TEAM' });
                let workflow = server.create('workflow', { name, status: 'Draft', kind, workspaceId: workspace.id });
                server.create('workflownode', { workflowId: workflow.id, category: 'trigger', kind: 'issue.created' });
                server.create('integrationconnector', {
                    key: 'jira',
                    name: 'Jira',
                    version: '1',
                    operations: [{
                        name: 'create_issue',
                        sideEffectClass: 'external_write',
                        inputSchema: {
                            type: 'object',
                            required: ['summary'],
                            properties: {
                                summary: { type: 'string', title: 'Summary', description: 'The issue summary' },
                                description: { type: 'string', title: 'Description', description: 'The issue text' }
                            }
                        },
                        outputSchema: {},
                        businessOutcomes: ['created'],
                        idempotent: false
                    }]
                });
                server.create('integrationconnection', { workspaceId: workspace.id, name: connection, connectorKey: 'jira', connectorVersion: '1' });
            }
        },
        {
            "The $kind workflow $name has a connection $connection of the Jira connector with remote choices": () => async function (kind, name, connection) {
                let workspace = server.create('workspace', { id: TEAM_WORKSPACE, name: 'Team', shortCode: 'TEAM' });
                let workflow = server.create('workflow', { name, status: 'Draft', kind, workspaceId: workspace.id });
                server.create('workflownode', { workflowId: workflow.id, category: 'trigger', kind: 'issue.created' });
                server.create('integrationconnector', {
                    key: 'jira',
                    name: 'Jira',
                    version: '1',
                    operations: [{
                        name: 'create_issue',
                        sideEffectClass: 'external_write',
                        inputSchema: {
                            type: 'object',
                            required: ['project'],
                            properties: {
                                project: { type: 'string', title: 'Project', description: 'The Jira project', 'x-options': { dependsOn: [] } },
                                issuetype: { type: 'string', title: 'Issue type', description: 'The Jira issue type', 'x-options': { dependsOn: ['project'] } }
                            }
                        },
                        outputSchema: {},
                        businessOutcomes: ['created'],
                        idempotent: false
                    }]
                });
                server.create('integrationconnection', { workspaceId: workspace.id, name: connection, connectorKey: 'jira', connectorVersion: '1' });
            }
        },
        {
            "The $kind workflow $name has a webhook trigger for $event on the connection $connection of the Jira connector": () => async function (kind, name, event, connection) {
                let workspace = server.create('workspace', { id: TEAM_WORKSPACE, name: 'Team', shortCode: 'TEAM' });
                let workflow = server.create('workflow', { name, status: 'Draft', kind, workspaceId: workspace.id });
                server.create('workflownode', { workflowId: workflow.id, category: 'trigger', kind: 'inbound_webhook', config: JSON.stringify({ connection, eventType: event }) });
                server.create('integrationconnector', { key: 'jira', name: 'Jira', version: '1' });
                server.create('integrationconnection', { workspaceId: workspace.id, name: connection, connectorKey: 'jira', connectorVersion: '1' });
            }
        },
        {
            "The Jira connector lists the custom field $title at $path": () => async function (title, path) {
                server.schema.integrationconnectors.findBy({ key: 'jira' }).update({ customFields: true });
                server.customFields = [{ path, title, type: 'string' }];
            }
        },
        {
            "The connection answers the next $count custom field list requests with an error": () => async function (count) {
                server.fieldListFailures = Number(count);
            }
        },
        {
            "Gaia answers every custom field list read with the status $status": () => async function (status) {
                server.fieldListReadStatus = Number(status);
            }
        },
        {
            "User adds the condition on the field titled $title $operator $value": (assert) => async function (title, operator, value) {
                await click('[data-add-condition]');
                // the title and path label has parentheses, which the choose helper would read as a selector
                await openSelect('[data-condition="0"] [data-field="workflownode.condition.field"]');
                let option = findSelectOption(new RegExp(`^${title} \\(`));
                assert.ok(option, `the field picker offers ${title}`);
                await click(option);
                await chooseOption('[data-condition="0"] [data-field="workflownode.condition.operator"]', operator);
                await fillIn('[data-condition="0"] [data-field="workflownode.condition.value"] input', value);
            }
        },
        {
            "The workflow $name has a create_issue step with the subject $subject": () => async function (name, subject) {
                let workflow = server.schema.workflows.findBy({ name });
                server.create('workflownode', { workflowId: workflow.id, category: 'action', kind: 'create_issue', config: JSON.stringify({ subject, projectId: "1" }) });
            }
        },
        {
            "The connection answers the next $count option list requests with an error": () => async function (count) {
                server.optionListFailures = Number(count);
            }
        },
        {
            "The workspace Team has a connection $connection of the GitHub connector": () => async function (connection) {
                server.create('workspace', { id: TEAM_WORKSPACE, name: 'Team', shortCode: 'TEAM' });
                server.create('integrationconnector', { key: 'github', name: 'GitHub', version: '1' });
                server.create('integrationconnection', { workspaceId: TEAM_WORKSPACE, name: connection });
            }
        },
        {
            "The Active workflow $name is called with the inputs $inputs": () => async function (name, inputs) {
                let workflow = server.create('workflow', { name, status: 'Active', version: 1 });
                let graph = { nodes: [{ category: 'trigger', kind: 'called', config: { inputs: inputs.split(', ') } }], edges: [] };
                server.create('workflowversion', { workflowId: String(workflow.id), number: 1, graph });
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
            "The workflow $id has an end step in its draft": () => async function (id) {
                server.create('workflownode', { workflowId: String(id), category: 'end', kind: 'end' });
            }
        },
        {
            "Gaia fails to list the versions": () => async function () {
                server.get('/workflowversion', () => new Response(500, {}, { status: 'ERROR', messages: ['down'] }));
            }
        },
        {
            "Gaia projects a $verdict load for the workflow": () => async function (verdict) {
                server.capacityVerdict = verdict;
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
            "User picks the version $number in the switcher": (assert) => async function (number) {
                await click('[data-workflow-version-switcher] [data-test-dropdown-trigger]');
                await click(`[data-workflow-version-item="${number}"]`);
                assert.ok(true, `User opens version ${number}`);
            }
        },
        {
            "User opens the compare dialog": (assert) => async function () {
                await click('[data-workflow-version-switcher] [data-test-dropdown-trigger]');
                await click('[data-workflow-compare-open]');
                assert.dom('[data-workflow-compare]').exists();
            }
        },
        {
            "User picks the draft in the switcher": (assert) => async function () {
                await click('[data-workflow-version-switcher] [data-test-dropdown-trigger]');
                await click('[data-workflow-version-draft]');
                assert.ok(true, 'User opens the draft');
            }
        },
        {
            "User goes back to the draft from the banner": (assert) => async function () {
                await click('[data-workflow-version-banner] [data-test-banner-action="0"]');
                assert.ok(true, 'User goes back to the draft');
            }
        },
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
            "User selects the $kind step": (assert) => async function (kind) {
                await triggerEvent(`${NODE(kind)} [data-node-header]`, 'pointerdown', { button: 0, clientX: 0, clientY: 0 });
                await triggerEvent('[data-canvas-viewport]', 'pointerup', { button: 0, clientX: 0, clientY: 0 });
                assert.ok(true, `User selects the ${kind} step`);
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
            "User chooses $kind as the workflow type": (assert) => async function (kind) {
                await chooseOption('[data-field="workflow.kind"]', kind);
                assert.ok(true, 'User chooses the workflow type');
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
            "User picks $value on the $setting switch": (assert) => async function (value, setting) {
                await click(`${CONFIG(setting)} [data-segmented-value="${value}"]`);
                assert.ok(true, `User picks ${value} on the ${setting}`);
            }
        },
        {
            "User adds the form field $field": (assert) => async function (field) {
                await click('[data-mapping-list="formFields"] [data-add="mapping-row"]');
                await chooseOption('[data-mapping-row="0"] [data-field="workflownode.config.formFields.field"]', field);
                await click('[data-mapping-row="0"] [data-select="workflownode.config.formFields.required"]');
                assert.ok(true, 'User adds a form field');
            }
        },
        {
            "User adds the called input $name": (assert) => async function (name) {
                await click('[data-mapping-list="inputs"] [data-add="mapping-row"]');
                await fillIn('[data-mapping-row="0"] [data-field="workflownode.config.inputs.name"] input', name);
                assert.ok(true, 'User adds a called input');
            }
        },
        {
            "User types $text in the $name input of the sub-process": (assert) => async function (text, name) {
                await fillIn(`[data-field="workflownode.config.inputs.${name}"] input`, text);
                assert.ok(true, `User types in the ${name} input`);
            }
        },
        {
            "User switches the $name input to the $mode mode": (assert) => async function (name, mode) {
                await click(`[data-input-row="${name}"] [data-segmented-value="${mode}"]`);
                assert.ok(true, `User picks ${mode} for ${name}`);
            }
        },
        {
            "User maps the $name input from the field $path": (assert) => async function (name, path) {
                await chooseOption(`[data-input-row="${name}"] [data-field="workflownode.config.inputs.${name}"]`, path);
                assert.ok(true, `User picks ${path} for ${name}`);
            }
        },
        {
            "User picks the choice $label for the fixed value of the $name input": (assert) => async function (label, name) {
                await chooseOption(`[data-input-row="${name}"] [data-field="workflownode.config.inputs.${name}"]`, label);
                assert.ok(true, `User picks ${label} for ${name}`);
            }
        },
        {
            "User picks the choice $label as the default of the $name map": (assert) => async function (label, name) {
                await chooseOption(`[data-value-map="${name}"] [data-field="workflownode.config.inputs.${name}.default"]`, label);
                assert.ok(true, `User picks ${label} as the default`);
            }
        },
        {
            "User retries the choices of the $name input": (assert) => async function (name) {
                await click(`[data-input-row="${name}"] [data-option-retry]`);
                assert.ok(true, `User retries ${name}`);
            }
        },
        {
            "User adds the row $index of the $name map for the issue type $ours with the choice $theirs": (assert) => async function (index, name, ours, theirs) {
                await click(`[data-value-map="${name}"] [data-add="mapping-row"]`);
                let row = `[data-value-map="${name}"] [data-mapping-row="${index}"]`;
                await chooseOption(`${row} [data-field="workflownode.config.inputs.${name}.from"]`, ours);
                await chooseOption(`${row} [data-field="workflownode.config.inputs.${name}.to"]`, theirs);
                assert.ok(true, `User maps ${ours} to the choice ${theirs}`);
            }
        },
        {
            "User types $text as the fixed value of the $name input": (assert) => async function (text, name) {
                await fillIn(`[data-input-row="${name}"] [data-field="workflownode.config.inputs.${name}"] input`, text);
                assert.ok(true, `User types ${text} for ${name}`);
            }
        },
        {
            "There is a system issue type named $name with the id $id": () => async function (name, id) {
                server.create('issuetype', { id, name, system: '1' });
            }
        },
        {
            "User maps the $name input from the source field $path": (assert) => async function (name, path) {
                await chooseOption(`[data-value-map="${name}"] [data-field="workflownode.config.inputs.${name}.source"]`, path);
                assert.ok(true, `User picks ${path} as the source of ${name}`);
            }
        },
        {
            "User adds the row $index of the $name map for the issue type $ours with the value $theirs": (assert) => async function (index, name, ours, theirs) {
                await click(`[data-value-map="${name}"] [data-add="mapping-row"]`);
                let row = `[data-value-map="${name}"] [data-mapping-row="${index}"]`;
                await chooseOption(`${row} [data-field="workflownode.config.inputs.${name}.from"]`, ours);
                await fillIn(`${row} [data-field="workflownode.config.inputs.${name}.to"] input`, theirs);
                assert.ok(true, `User maps ${ours} to ${theirs}`);
            }
        },
        {
            "User types $text as the default of the $name map": (assert) => async function (text, name) {
                await fillIn(`[data-value-map="${name}"] [data-field="workflownode.config.inputs.${name}.default"] input`, text);
                assert.ok(true, `User types ${text} as the default`);
            }
        },
        {
            "The $name map shows $count rows": (assert) => async function (name, count) {
                assert.dom(`[data-value-map="${name}"] [data-mapping-row]`).exists({ count: Number(count) });
            }
        },
        {
            "User applies the default mapping": (assert) => async function () {
                await click('[data-apply-default-mapping]');
                assert.strictEqual(find('[data-default-mapping-result]')?.textContent.trim(), 'Filled 2 fields');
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
                await click('[data-workflow-publish-dialog] [data-btn="save"]');
                assert.ok(true, 'User publishes the workflow');
            }
        },
        {
            "User opens the publish dialog": (assert) => async function () {
                await click('[data-workflow-publish]');
                assert.ok(true, 'User opens the publish dialog');
            }
        },
        {
            "User publishes from the dialog": (assert) => async function () {
                await click('[data-workflow-publish-dialog] [data-btn="save"]');
                assert.ok(true, 'User publishes from the dialog');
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
            "The step form has no Apply default mapping button": (assert) => async function () {
                assert.ok(find('[data-step-form]'), 'the step form is open');
                assert.notOk(find('[data-apply-default-mapping]'), 'no button without defaults');
            }
        },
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
            "The editor is read-only": (assert) => async function () {
                assert.dom('[data-workflow-version-banner]').exists();
                assert.dom('[data-palette-kind]').doesNotExist();
                assert.dom('[data-workflow-save]').doesNotExist();
                assert.dom('[data-workflow-publish]').doesNotExist();
            }
        },
        {
            "The palette has the Integrations group": (assert) => async function () {
                assert.dom('[data-palette-category="integrations"] [data-palette-kind="inbound_webhook"]').exists();
            }
        },
        {
            "The palette has the $kind step in the Integrations group": (assert) => async function (kind) {
                assert.dom(`[data-palette-category="integrations"] [data-palette-kind="${kind}"]`).exists();
            }
        },
        {
            "The palette has no Integrations group": (assert) => async function () {
                assert.dom('[data-palette-category="integrations"]').doesNotExist();
                assert.dom('[data-palette-kind="inbound_webhook"]').doesNotExist();
                assert.dom('[data-palette-kind="connector_action"]').doesNotExist();
            }
        },
        {
            "The editor can be edited": (assert) => async function () {
                assert.dom('[data-workflow-version-banner]').doesNotExist();
                assert.dom('[data-palette-kind="filter"]').exists();
                assert.dom('[data-workflow-save]').exists();
            }
        },
        {
            "The comparison lists $count added step": (assert) => async function (count) {
                assert.dom('[data-workflow-compare-step="added"]').exists({ count: Number(count) });
                assert.dom('[data-workflow-compare-summary]').includesText(`${count} steps added`);
            }
        },
        {
            "The comparison says there are no differences": (assert) => async function () {
                assert.dom('[data-workflow-compare-empty]').exists();
            }
        },
        {
            "The version switcher is hidden": (assert) => async function () {
                assert.dom('[data-workflow-version-switcher]').doesNotExist();
            }
        },
        {
            "The version switcher is disabled": (assert) => async function () {
                assert.dom('[data-workflow-version-failed]').isDisabled();
            }
        },
        {
            "The version switcher lists the versions $numbers": (assert) => async function (numbers) {
                await click('[data-workflow-version-switcher] [data-test-dropdown-trigger]');
                assert.deepEqual(findAll('[data-workflow-version-item]').map(item => item.dataset.workflowVersionItem), numbers.split(', '));
                await click('[data-workflow-version-switcher] [data-test-dropdown-trigger]');
            }
        },
        {
            "The workflow URL has the version $number": (assert) => async function (number) {
                assert.ok(currentURL().includes(`version=${number}`), `URL ${currentURL()} has version ${number}`);
            }
        },
        {
            "The workflow URL has no version": (assert) => async function () {
                assert.notOk(currentURL().includes('version='), currentURL());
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
            "The publish dialog shows a $verdict verdict": (assert) => async function (verdict) {
                assert.dom(`[data-workflow-publish-verdict="${verdict}"]`).exists();
            }
        },
        {
            "The publish dialog shows the figures": (assert) => async function () {
                assert.dom('[data-workflow-publish-figures]').includesText('1200');
                assert.dom('[data-workflow-publish-lane="internal"]').exists();
                assert.dom('[data-workflow-publish-quota]').includesText('slack');
            }
        },
        {
            "The publish dialog shows the advice": (assert) => async function () {
                assert.dom('[data-workflow-publish-advice]').includesText('Lower the trigger rate');
            }
        },
        {
            "The publish dialog offers $label": (assert) => async function (label) {
                assert.dom('[data-workflow-publish-dialog] [data-btn="save"]').hasText(label);
            }
        },
        {
            "The publish dialog offers no publish button": (assert) => async function () {
                assert.dom('[data-workflow-publish-dialog] [data-btn="save"]').doesNotExist();
            }
        },
        {
            "The publish dialog is closed": (assert) => async function () {
                assert.dom('[data-workflow-publish-dialog]').doesNotExist();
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
            "The workflow $name has the kind $kind": (assert) => async function (name, kind) {
                assert.strictEqual(server.schema.workflows.findBy({ name })?.kind, kind);
            }
        },
        {
            "The workflow type is read-only showing $label": (assert) => async function (label) {
                assert.dom('[data-workflow-details] [data-workflow-kind]').includesText(label);
                assert.dom('[data-workflow-details] [data-field="workflow.kind"] .ember-power-select-trigger').doesNotExist();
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
            "The $name input is marked required": (assert) => async function (name) {
                assert.dom(`[data-input-row="${name}"] .field-text__required, [data-input-row="${name}"] .field-select__required`).exists();
            }
        },
        {
            "The $name input asks to pick $other first": (assert) => async function (name, other) {
                assert.dom(`[data-input-row="${name}"] [data-option-missing]`).includesText(other);
            }
        },
        {
            "The $name input shows the error $message": (assert) => async function (name, message) {
                assert.dom(`[data-input-row="${name}"] [data-option-failed]`).includesText(message);
            }
        },
        {
            "User writes a concat of the field $path and the text $text in the $name input": (assert) => async function (path, text, name) {
                let row = `[data-input-row="${name}"]`;
                let node = at => `${row} [data-test-expression-node="${at}"]`;
                let pick = async (at, menu, entry) => {
                    await click(`${node(at)} > .workflow-expression-node__row [data-test-${menu}-menu] [data-test-dropdown-trigger]`);
                    await click(`${node(at)} > .workflow-expression-node__row [data-test-${menu}-menu] ${entry}`);
                };
                await pick('', 'expression-form', '[data-test-expression-form="call"]');
                await pick('', 'expression-function', '[data-test-expression-function="concat"]');
                await pick('concat[0]', 'expression-form', '[data-test-expression-form="field"]');
                await chooseOption(`${node('concat[0].field')}`, path);
                await click(`${node('concat')} > .workflow-expression-node__slots > [data-test-expression-add]`);
                await fillIn(`${node('concat[1]')} [data-test-expression-literal="string"]`, text);
                assert.ok(true, `User writes the expression of ${name}`);
            }
        },
        {
            "User adds the transform output $name with the text $text": (assert) => async function (name, text) {
                let index = findAll('[data-mapping-list="outputs"] [data-mapping-row]').length;
                await click('[data-mapping-list="outputs"] [data-add="mapping-row"]');
                let row = `[data-mapping-list="outputs"] [data-mapping-row="${index}"]`;
                await fillIn(`${row} [data-field="workflownode.config.outputs.name"] input`, name);
                let root = `${row} [data-test-expression-node=""]`;
                await click(`${root} [data-test-expression-type-menu] [data-test-dropdown-trigger]`);
                await click(`${root} [data-test-expression-type-menu] [data-test-expression-type="string"]`);
                await fillIn(`${root} [data-test-expression-literal="string"]`, text);
                assert.ok(true, `User adds the transform output ${name}`);
            }
        },
        {
            "The $name input offers the field $path": (assert) => async function (name, path) {
                await click(`[data-input-row="${name}"] [data-field="workflownode.config.inputs.${name}"] .ember-power-select-trigger`);
                assert.ok(findAll('.ember-power-select-option').some(option => option.textContent.trim() === path), `${path} is offered`);
            }
        },
        {
            "The outputs show the error $message": (assert) => async function (message) {
                assert.dom('[data-step-form]').includesText(message);
            }
        },
        {
            "User edits the $name input as an expression": (assert) => async function (name) {
                await click(`[data-edit-as-expression="${name}"]`);
                assert.ok(true, `User opens ${name} in the expression editor`);
            }
        },
        {
            "The $name input shows the message $message": (assert) => async function (name, message) {
                assert.dom(`[data-input-row="${name}"]`).includesText(message);
            }
        },
        {
            "The $name input is in the $mode mode": (assert) => async function (name, mode) {
                assert.dom(`[data-input-row="${name}"] [data-segmented-value="${mode}"]`).hasAttribute('aria-checked', 'true');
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
            "The $setting list shows the message $message": (assert) => async function (setting, message) {
                assert.dom(`[data-config-field="${setting}"] [role="alert"]`).hasText(message);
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
            "The trigger custom fields error is $message": (assert) => async function (message) {
                assert.ok(find('[data-custom-fields-failed]')?.textContent.includes(message), 'the error is shown');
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
