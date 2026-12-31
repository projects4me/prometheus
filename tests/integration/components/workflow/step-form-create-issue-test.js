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
        this.set('applied', []);
        this.set('onApply', (node, name, config) => {
            this.applied.push(config);
        });
        this.set('onRemove', () => {});
        this.set('workflowKind', 'integration_flow');
    });

    const template = hbs`<Workflow::StepForm @node={{this.node}} @projects={{this.projects}} @users={{this.users}} @payloadFields={{this.payloadFields}} @workflowKind={{this.workflowKind}} @onApply={{this.onApply}} @onRemove={{this.onRemove}} />`;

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
        assert.dom('[data-config-field="status"]').doesNotExist();
        this.set('workflowKind', 'record');
        await render(template);
        assert.dom('[data-config-field="priority"] [data-value-map]').doesNotExist();
    });
});
