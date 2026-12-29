/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const CONCAT = { expr: { concat: [{ field: 'issue.subject' }, '!'] } };
const MAP = { expr: { valueMap: [{ field: 'issue.type' }, { a: 'x', b: 'y' }] } };

module('Integration | Component | workflow/input-row', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('property', { name: 'summary', title: 'Summary', description: '', type: 'string', required: true });
        this.set('payloadFields', [{ path: 'issue.subject', type: 'string' }, { path: 'issue.type', type: 'string' }]);
        this.set('changes', []);
        this.set('onChange', value => {
            this.changes.push(value);
            this.set('value', value);
        });
        this.set('error', null);
    });

    const template = hbs`<Workflow::InputRow @property={{this.property}} @value={{this.value}} @payloadFields={{this.payloadFields}} @error={{this.error}} @onChange={{this.onChange}} />`;

    test('a saved expression that is not a value map opens in Expression mode', async function (assert) {
        this.set('value', CONCAT);
        await render(template);
        assert.dom('[data-input-expression="summary"] [data-test-expression-editor]').exists();
        assert.dom('[data-input-row="summary"] [data-value-map]').doesNotExist();
    });

    test('a saved value map opens in the table and can be edited as an expression', async function (assert) {
        this.set('value', MAP);
        await render(template);
        assert.dom('[data-value-map="summary"]').exists();
        await click('[data-edit-as-expression="summary"]');
        assert.dom('[data-value-map]').doesNotExist();
        assert.dom('[data-input-expression="summary"] [data-test-expression-editor]').exists();
        assert.deepEqual(this.value, MAP, 'the tree is kept as it is');
    });

    test('an error is shown on the input in Expression mode', async function (assert) {
        this.set('value', CONCAT);
        this.set('error', 'config.inputs.summary.expr: refused');
        await render(template);
        assert.dom('[data-input-error]').hasText('config.inputs.summary.expr: refused');
    });
});
