/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { selectChoose } from 'ember-power-select/test-support';

module('Integration | Component | workflow/step-form create_issue', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('node', { key: 'n1', name: '', category: 'action', kind: 'create_issue', config: { subject: 'x' }, optionalPorts: [] });
        this.set('projects', [
            { id: '1', name: 'Alpha', issuetypes: [{ id: '11', name: 'Bug' }], issuestatuses: [{ id: '21', name: 'In Progress' }], members: ['7'] },
            { id: '2', name: 'Beta', issuetypes: [{ id: '12', name: 'Task' }], issuestatuses: [], members: [] }
        ]);
        this.set('users', [{ label: 'Ann', value: '7' }, { label: 'Bob', value: '8' }]);
        this.set('payloadFields', [{ path: 'event.issue.fields.priority.name', type: 'string' }]);
        this.set('priorities', ['blocker', 'critical', 'high', 'medium', 'low'].map(id => ({ id, label: id })));
        this.set('applied', []);
        this.set('onApply', (node, name, config) => {
            this.applied.push(config);
        });
        this.set('onRemove', () => {});
        this.set('workflowKind', 'integration_flow');
    });

    const template = hbs`<Workflow::StepForm @node={{this.node}} @projects={{this.projects}} @priorities={{this.priorities}} @users={{this.users}} @payloadFields={{this.payloadFields}} @workflowKind={{this.workflowKind}} @onApply={{this.onApply}} @onRemove={{this.onRemove}} />`;

    test('an integration flow requires a project and refuses an apply without one', async function (assert) {
        await render(template);
        assert.dom('[data-config-field="projectId"]').exists();
        await click('[data-apply-step]');
        assert.strictEqual(this.applied.length, 0);
        assert.dom('[data-config-field="projectId"] [role="alert"]').hasText('Pick the project the issue is created in.');
    });

    test('the type list follows the project, a type of another project is cleared, and the save sends projectId', async function (assert) {
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', typeId: '11' } });
        await render(template);
        await selectChoose('[data-config-field="projectId"]', 'Beta');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0], { subject: 'x', projectId: '2' }, 'the type of Alpha is cleared');
        await selectChoose('[data-config-field="typeId"]', 'Task');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[1], { subject: 'x', projectId: '2', typeId: '12' });
    });

    test('a record workflow has no project field', async function (assert) {
        this.set('workflowKind', 'record');
        await render(template);
        assert.deepEqual([...this.element.querySelectorAll('[data-config-field]')].map(el => el.dataset.configField).filter(name => ['projectId', 'typeId', 'subject'].includes(name)), ['subject', 'typeId']);
    });

    test('a type that belongs to the new project, or an event expression, is kept when the project changes', async function (assert) {
        this.set('projects', [
            { id: '1', name: 'Alpha', issuetypes: [{ id: '11', name: 'Bug' }] },
            { id: '2', name: 'Beta', issuetypes: [{ id: '11', name: 'Bug' }] }
        ]);
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', typeId: '11' } });
        await render(template);
        await selectChoose('[data-config-field="projectId"]', 'Beta');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0], { subject: 'x', projectId: '2', typeId: '11' });
    });

    test('an integration flow maps the priority and saves the valueMap tree', async function (assert) {
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1' } });
        await render(template);
        await click('[data-config-field="priority"] [data-field="workflownode.config.priority.mode"] [data-segmented-value="map"]');
        await selectChoose('[data-config-field="priority"] [data-value-map]', 'event.issue.fields.priority.name');
        await click('[data-config-field="priority"] [data-add="mapping-row"]');
        await fillIn('[data-config-field="priority"] [data-field="workflownode.config.inputs.priority.from"] input', 'High');
        await selectChoose('[data-config-field="priority"] [data-mapping-row="0"]', 'Critical');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0].priority, { expr: { valueMap: [{ field: 'event.issue.fields.priority.name' }, { object: { High: 'critical' } }] } });
    });

    test('a saved valueMap opens in Map values mode and a record workflow has no mode switch', async function (assert) {
        let tree = { expr: { valueMap: [{ field: 'event.issue.fields.priority.name' }, { object: { High: 'critical' } }] } };
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', priority: tree } });
        await render(template);
        assert.dom('[data-config-field="priority"] [data-value-map]').exists();
        this.set('workflowKind', 'record');
        await render(template);
        assert.dom('[data-config-field="priority"] [data-value-map]').doesNotExist();
    });

    test('the priority picker lists the priorities it is given and saves the key', async function (assert) {
        this.set('priorities', [{ id: 'urgent', label: 'Urgent' }, { id: 'medium', label: 'Whatever' }]);
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1' } });
        await render(template);
        await click('[data-config-field="priority"] .ember-power-select-trigger');
        assert.deepEqual([...document.querySelectorAll('.ember-power-select-option')].map(option => option.textContent.trim()), ['Urgent', 'Medium'], 'Gaia\'s list, labelled from the translations when they have the key');
        await selectChoose('[data-config-field="priority"]', 'Urgent');
        await click('[data-apply-step]');
        assert.strictEqual(this.applied[0].priority, 'urgent');
        assert.dom('[data-config-field="priority"] [data-field="workflownode.config.priority"]').exists();
    });

    test('the status picker lists the project\'s statuses and saves the id', async function (assert) {
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1' } });
        await render(template);
        await selectChoose('[data-config-field="status"] [data-field="workflownode.config.status"]', 'In Progress');
        await click('[data-apply-step]');
        assert.strictEqual(this.applied[0].status, '21');
    });

    test('the status maps values and a saved status tree reopens in Map values mode', async function (assert) {
        let tree = { expr: { valueMap: [{ field: 'event.issue.fields.status.name' }, { object: { Doing: '21' } }] } };
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', status: tree } });
        await render(template);
        assert.dom('[data-config-field="status"] [data-value-map]').exists();
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0].status, tree);
    });

    test('a status of another project is cleared when the project changes', async function (assert) {
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', status: '21' } });
        await render(template);
        await selectChoose('[data-config-field="projectId"]', 'Beta');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0], { subject: 'x', projectId: '2' });
    });

    test('a valid priority and status show no warning in an integration flow', async function (assert) {
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', priority: 'high', status: '21' } });
        await render(template);
        assert.dom('[data-lookup-template-warning]').doesNotExist();
    });

    test('a raw template in the priority or the status shows the warning', async function (assert) {
        this.set('node', { ...this.node, config: { subject: 'x', projectId: '1', priority: '{event.issue.fields.priority.name}', status: '{event.issue.fields.status.name}' } });
        await render(template);
        assert.dom('[data-lookup-template-warning="priority"]').exists();
        assert.dom('[data-lookup-template-warning="status"]').exists();
    });

    test('a record workflow has no status and a picked priority shows no warning', async function (assert) {
        this.set('workflowKind', 'record');
        this.set('node', { ...this.node, config: { subject: 'x', priority: 'high' } });
        await render(template);
        assert.dom('[data-config-field="status"]').doesNotExist();
        assert.dom('[data-lookup-template-warning]').doesNotExist();
    });
});

module('Integration | Component | workflow/step-form set_field and set_status', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('node', { key: 'n1', name: '', category: 'action', kind: 'set_field', config: { field: 'priority' }, optionalPorts: [] });
        this.set('projects', [
            { id: '1', name: 'Alpha', issuetypes: [], issuestatuses: [{ id: '21', name: 'Open' }, { id: '22', name: 'Done' }], members: ['7'], milestones: [{ id: '31', name: 'M1' }] },
            { id: '2', name: 'Beta', issuetypes: [], issuestatuses: [{ id: '23', name: 'Open' }], members: ['8'], milestones: [{ id: '32', name: 'M2' }] }
        ]);
        this.set('scope', ['1']);
        this.set('users', [{ label: 'Ann', value: '7' }, { label: 'Bob', value: '8' }]);
        this.set('payloadFields', [{ path: 'priority', type: 'string' }, { path: 'milestoneId', type: 'string' }, { path: 'subject', type: 'string' }]);
        this.set('priorities', ['high', 'low'].map(id => ({ id, label: id })));
        this.set('applied', []);
        this.set('onApply', (node, name, config) => this.applied.push(config));
        this.set('onRemove', () => {});
    });

    const template = hbs`<Workflow::StepForm @node={{this.node}} @projects={{this.projects}} @scope={{this.scope}} @priorities={{this.priorities}} @users={{this.users}} @payloadFields={{this.payloadFields}} @workflowKind="record" @onApply={{this.onApply}} @onRemove={{this.onRemove}} />`;

    test('field priority shows the priority picker and saves the key', async function (assert) {
        await render(template);
        await selectChoose('[data-config-field="value"]', 'High');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0], { field: 'priority', value: 'high' });
    });

    test('field milestoneId lists the scope project milestones', async function (assert) {
        this.set('node', { ...this.node, config: { field: 'milestoneId', value: '31' } });
        await render(template);
        assert.dom('[data-config-field="value"]').includesText('M1');
        await selectChoose('[data-config-field="value"]', 'M1');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0], { field: 'milestoneId', value: '31' });
    });

    test('a non-lookup field shows text', async function (assert) {
        this.set('node', { ...this.node, config: { field: 'subject', value: 'x' } });
        await render(template);
        assert.dom('[data-config-field="value"] input').hasValue('x');
    });

    test('set_status lists distinct status names and saves the name', async function (assert) {
        this.set('scope', []);
        this.set('node', { key: 'n1', name: '', category: 'action', kind: 'set_status', config: { status: 'Done' }, optionalPorts: [] });
        await render(template);
        assert.dom('[data-config-field="status"]').includesText('Done', 'the saved value shows');
        await selectChoose('[data-config-field="status"]', 'Open');
        await click('[data-apply-step]');
        assert.deepEqual(this.applied[0], { status: 'Open' });
    });
});
