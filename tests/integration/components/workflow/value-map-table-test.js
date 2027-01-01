/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { fillIn, render } from '@ember/test-helpers';
import Service from '@ember/service';
import { hbs } from 'ember-cli-htmlbars';
import { readValueMap } from 'prometheus/utils/workflow/value-map';

module('Integration | Component | workflow/value-map-table', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('property', { name: 'priority', choices: [] });
        this.set('payloadFields', [{ path: 'issue.severity', type: 'string' }]);
        this.set('toOptions', [{ label: 'Critical', value: 'critical' }, { label: 'Low', value: 'low' }]);
        this.set('onChange', () => {});
    });

    test('a saved tree reads back into the rows, the right side from @toOptions', async function (assert) {
        this.set('value', { expr: { valueMap: [{ field: 'issue.severity' }, { object: { High: 'critical' } }] } });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.payloadFields}} @toOptions={{this.toOptions}} @fromTitle="Their priority" @toTitle="Our priority" @onChange={{this.onChange}} />`);
        assert.dom('[data-mapping-row]').exists({ count: 1 });
        assert.dom('[data-mapping-row="0"] [data-field$=".from"] input').hasValue('High');
        assert.dom('[data-mapping-row="0"]').includesText('Critical');
        assert.dom('[data-mapping-row="0"]').includesText('Their priority');
        assert.dom('[data-mapping-row="0"]').includesText('Our priority');
    });

    test('a saved value no option lists shows as itself', async function (assert) {
        this.set('value', { expr: { valueMap: [{ field: 'issue.severity' }, { object: { High: 'blocker' } }] } });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.payloadFields}} @toOptions={{this.toOptions}} @onChange={{this.onChange}} />`);
        assert.dom('[data-mapping-row="0"]').includesText('blocker');
    });

    test('@fromOptions gives the left column a picker', async function (assert) {
        this.set('fromOptions', [{ label: 'Top priority', value: 'Highest' }]);
        this.set('value', { expr: { valueMap: [{ field: 'issue.priority' }, { object: { Highest: 'critical' } }] } });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.payloadFields}} @fromOptions={{this.fromOptions}} @toOptions={{this.toOptions}} @onChange={{this.onChange}} />`);
        assert.dom('[data-mapping-row="0"]').includesText('Top priority');
        assert.dom('[data-mapping-row="0"] [data-field$=".from"] input[type="text"]').doesNotExist();
    });

    test('the default headings show without @fromTitle and @toTitle', async function (assert) {
        this.set('value', { expr: { valueMap: [{ field: 'issue.severity' }, { object: { High: 'critical' } }] } });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.payloadFields}} @toOptions={{this.toOptions}} @onChange={{this.onChange}} />`);
        assert.dom('[data-mapping-row="0"]').includesText('Our value');
        assert.dom('[data-mapping-row="0"]').includesText('Their value');
    });

    test('typing a left value stores it in the tree with the option value on the right', async function (assert) {
        let trees = [];
        this.set('onChange', tree => trees.push(tree));
        this.set('value', { expr: { valueMap: [{ field: 'issue.severity' }, { object: { High: 'critical' } }] } });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.payloadFields}} @toOptions={{this.toOptions}} @onChange={{this.onChange}} />`);
        await fillIn('[data-mapping-row="0"] [data-field$=".from"] input', 'Urgent');
        assert.deepEqual(readValueMap(trees.at(-1)).rows, [{ from: 'Urgent', to: 'critical' }]);
    });

    test('a source field with a remote choices marker lists its values in the left column', async function (assert) {
        this.set('connection', { id: '1' });
        this.set('marked', [{ path: 'event.issue.fields.issuetype.name', type: 'string', options: { operation: 'issue.create', field: 'issuetype' } }]);
        this.set('value', { expr: { valueMap: [{ field: 'event.issue.fields.issuetype.name' }, { object: { Story: 'critical' } }] } });
        this.owner.register('service:integration-option-list', class extends Service {
            async load() {
                return { options: [{ label: 'Bug', value: 'Bug' }, { label: 'Task', value: 'Task' }], truncated: false };
            }
        });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.marked}} @connection={{this.connection}} @toOptions={{this.toOptions}} @onChange={{this.onChange}} />`);
        assert.dom('[data-mapping-row="0"] [data-field$=".from"]').exists();
        assert.dom('[data-mapping-row="0"] [data-field$=".from"] input[type="text"]').doesNotExist('a picker, not free text');
        assert.dom('[data-mapping-row="0"]').includesText('Story', 'a saved value the list lacks shows as it is');
    });
    test('a failed option list leaves the left column as free text', async function (assert) {
        this.set('connection', { id: '1' });
        this.set('marked', [{ path: 'event.issue.fields.issuetype.name', type: 'string', options: { operation: 'issue.create', field: 'issuetype' } }]);
        this.set('value', { expr: { valueMap: [{ field: 'event.issue.fields.issuetype.name' }, { object: { Story: 'critical' } }] } });
        this.owner.register('service:integration-option-list', class extends Service {
            async load() {
                throw new Error('nope');
            }
        });
        await render(hbs`<Workflow::ValueMapTable @property={{this.property}} @value={{this.value}} @payloadFields={{this.marked}} @connection={{this.connection}} @toOptions={{this.toOptions}} @onChange={{this.onChange}} />`);
        assert.dom('[data-mapping-row="0"] [data-field$=".from"] input').exists('still typeable');
    });
});
