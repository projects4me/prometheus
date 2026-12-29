/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn, findAll } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const CONCAT = {
    concat: [{ field: 'issue.subject' }, ' (', { field: 'issue.number' }, ')']
};

const node = (path) => `[data-test-expression-node="${path}"]`;

/**
 * Opens a node's menu and picks an entry, as a person does.
 */
async function pick(path, menu, entry) {
    await click(`${node(path)} > .workflow-expression-node__row [data-test-${menu}-menu] [data-test-dropdown-trigger]`);
    await click(`${node(path)} > .workflow-expression-node__row [data-test-${menu}-menu] ${entry}`);
}

async function chooseField(path, label) {
    await click(`${node(path)} .ember-power-select-trigger`);
    await click(findAll('.ember-power-select-option').find((option) => option.textContent.trim() === label));
}

module('Integration | Component | workflow/expression-editor', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.set('value', undefined);
        this.set('fields', ['issue.subject', 'issue.number']);
        this.set('changes', []);
        this.set('onChange', (tree, valid) => {
            this.changes.push({ tree, valid });
            this.set('value', tree);
        });
    });

    const template = hbs`<Workflow::ExpressionEditor @value={{this.value}} @fields={{this.fields}} @onChange={{this.onChange}} @label="Title" />`;

    test('it builds a concat of fields and text through the UI', async function (assert) {
        await render(template);
        assert.dom(node('')).hasAttribute('data-expression-form', 'literal', 'no value is the null literal');

        await pick('', 'expression-form', '[data-test-expression-form="call"]');
        assert.strictEqual(this.changes.length, 0, 'choosing the form waits for a function');
        await pick('', 'expression-function', '[data-test-expression-function="concat"]');
        assert.deepEqual(this.value, { concat: [''] });
        assert.dom(`${node('concat')} [data-test-expression-signature]`).hasText('concat(string|number…) → string');

        await pick('concat[0]', 'expression-form', '[data-test-expression-form="field"]');
        await chooseField('concat[0].field', 'issue.subject');
        await click(`${node('concat')} > .workflow-expression-node__slots > [data-test-expression-add]`);
        await fillIn(`${node('concat[1]')} [data-test-expression-literal="string"]`, ' (');
        await click(`${node('concat')} > .workflow-expression-node__slots > [data-test-expression-add]`);
        await pick('concat[2]', 'expression-form', '[data-test-expression-form="field"]');
        await chooseField('concat[2].field', 'issue.number');
        await click(`${node('concat')} > .workflow-expression-node__slots > [data-test-expression-add]`);
        await fillIn(`${node('concat[3]')} [data-test-expression-literal="string"]`, ')');

        assert.deepEqual(this.value, CONCAT);
        assert.true(this.changes[this.changes.length - 1].valid);
        assert.dom('[data-test-expression-error] span').doesNotExist('no node has an error');
    });

    test('it reopens a tree without changing it', async function (assert) {
        let tree = { upper: [{ concat: [{ field: 'issue.subject' }, { decimal: '12.50' }, 3, null] }] };
        this.set('value', tree);
        await render(template);
        assert.dom(`${node('upper')} [data-test-expression-function-menu] [data-test-dropdown-trigger]`).includesText('upper');
        assert.dom(`${node('upper[0].concat[1].decimal')} [data-test-expression-literal="decimal"]`).hasValue('12.50');
        assert.dom(`${node('upper[0].concat[2]')} [data-test-expression-literal="integer"]`).hasValue('3');
        assert.dom(`${node('upper[0].concat[3]')} [data-test-expression-literal="null"]`).exists();
        assert.strictEqual(this.changes.length, 0, 'opening calls nothing');
        assert.strictEqual(this.value, tree);
    });

    test('a wrong argument type shows its error at that node, and fixing it clears it', async function (assert) {
        this.set('value', { concat: ['a', true] });
        await render(template);
        assert.dom(node('concat[1]')).hasClass('is-invalid');
        assert.dom(`${node('concat[1]')} > [data-test-expression-error]`).includesText('Argument 2 of "concat" must be string|number, not boolean');
        assert.dom(node('concat[0]')).doesNotHaveClass('is-invalid');
        assert.dom(node('concat')).doesNotHaveClass('is-invalid');

        await pick('concat[1]', 'expression-type', '[data-test-expression-type="string"]');
        assert.deepEqual(this.value, { concat: ['a', ''] });
        assert.true(this.changes[0].valid);
        assert.dom(node('concat[1]')).doesNotHaveClass('is-invalid');
    });

    test('slots offer only what their type can take', async function (assert) {
        this.set('value', { not: [true] });
        await render(template);
        await click(`${node('not[0]')} [data-test-expression-type-menu] [data-test-dropdown-trigger]`);
        assert.deepEqual(
            findAll(`${node('not[0]')} [data-test-expression-type]`).map((item) => item.dataset.testExpressionType),
            ['boolean', 'null']
        );
        await pick('not[0]', 'expression-form', '[data-test-expression-form="call"]');
        assert.dom(`${node('not[0]')} [data-test-expression-function="concat"]`).doesNotExist('no text function in a yes/no slot');
        assert.dom(`${node('not[0]')} [data-test-expression-function="and"]`).exists('a yes/no function');
    });

    test('optional and variadic arguments are added and removed', async function (assert) {
        this.set('value', { concat: ['a', 'b'] });
        await render(template);
        assert.dom(`${node('concat')} [data-test-expression-remove]`).exists({ count: 2 });
        await click(`${node('concat')} [data-test-expression-remove="0"]`);
        assert.deepEqual(this.value, { concat: ['b'] });
        assert.dom(`${node('concat')} [data-test-expression-remove]`).doesNotExist('concat takes at least one');

        this.set('value', { substring: ['abc', 1] });
        assert.dom(`${node('substring')} [data-test-expression-remove]`).doesNotExist('substring takes at least two');
        await click(`${node('substring')} > .workflow-expression-node__slots > [data-test-expression-add]`);
        assert.deepEqual(this.value, { substring: ['abc', 1, 0] });
        assert.dom(`${node('substring')} > .workflow-expression-node__slots > [data-test-expression-add]`).doesNotExist('no more than three');
        assert.dom(`${node('substring')} [data-test-expression-remove="2"]`).exists('the optional one can be removed');
        await click(`${node('substring')} [data-test-expression-remove="2"]`);
        assert.deepEqual(this.value, { substring: ['abc', 1] });
    });

    test('a field outside the list and a whole number being typed show their messages', async function (assert) {
        this.set('value', { concat: [{ field: 'issue.gone' }, 1] });
        await render(template);
        assert.dom(`${node('concat[0].field')} > [data-test-expression-error]`).hasText('Unknown field');
        await fillIn(`${node('concat[1]')} [data-test-expression-literal="integer"]`, '1.5');
        assert.dom(`${node('concat[1]')} > [data-test-expression-error]`).hasText('Enter a whole number');
        assert.strictEqual(this.changes.length, 1, 'the parent hears the tree is not valid');
        assert.deepEqual(this.changes[0], { tree: { concat: [{ field: 'issue.gone' }, 1] }, valid: false }, 'the tree is unchanged');
        await fillIn(`${node('concat[1]')} [data-test-expression-literal="integer"]`, '15');
        assert.deepEqual(this.value, { concat: [{ field: 'issue.gone' }, 15] });
        assert.false(this.changes[1].valid, 'the unknown field keeps it invalid');
    });

    test('a node reused for another argument drops its draft and pending function pick', async function (assert) {
        this.set('value', { concat: ['a', 1, 'c'] });
        await render(template);
        await fillIn(`${node('concat[1]')} [data-test-expression-literal="integer"]`, 'x');
        assert.dom(`${node('concat[1]')} > [data-test-expression-error]`).hasText('Enter a whole number');
        await click(`${node('concat')} [data-test-expression-remove="0"]`);
        assert.deepEqual(this.value, { concat: [1, 'c'] });
        assert.dom(`${node('concat[1]')} > [data-test-expression-error]`).hasNoText('the draft went with its value');
        assert.dom(`${node('concat[1]')}`).hasAttribute('data-expression-form', 'literal');

        await pick('concat[1]', 'expression-form', '[data-test-expression-form="call"]');
        assert.dom(`${node('concat[1]')}`).hasAttribute('data-expression-form', 'call');
        await pick('concat[1]', 'expression-form', '[data-test-expression-form="literal"]');
        assert.deepEqual(this.value, { concat: [1, 'c'] }, 'going back from a pending pick keeps the value');
        assert.dom(`${node('concat[1]')}`).hasAttribute('data-expression-form', 'literal');
    });

    test('Gaia errors show at their node and others above the tree', async function (assert) {
        this.set('value', { concat: ['a'] });
        this.set('errors', { 'concat[0]': 'Too long', other: 'Something else' });
        await render(hbs`<Workflow::ExpressionEditor @value={{this.value}} @errors={{this.errors}} @onChange={{this.onChange}} />`);
        assert.dom(`${node('concat[0]')} > [data-test-expression-error]`).hasText('Too long');
        assert.dom('[data-test-expression-error-other]').hasText('Something else');
    });

    test('the function picker filters by name', async function (assert) {
        this.set('value', { concat: ['a'] });
        await render(template);
        await click(`${node('concat')} [data-test-expression-function-menu] [data-test-dropdown-trigger]`);
        await fillIn(`${node('concat')} > .workflow-expression-node__row [data-test-expression-function-search]`, 'upp');
        assert.deepEqual(
            findAll(`${node('concat')} > .workflow-expression-node__row [data-test-expression-function]`).map((item) => item.dataset.testExpressionFunction),
            ['upper']
        );
        await click(`${node('concat')} > .workflow-expression-node__row [data-test-expression-function="upper"]`);
        assert.deepEqual(this.value, { upper: ['a'] }, 'the first argument still fits and is kept');
    });

    test('it builds a valueMap call with an object table and previews it against the sample', async function (assert) {
        this.set('fields', ['issue.status']);
        await render(template);
        await pick('', 'expression-form', '[data-test-expression-form="call"]');
        await pick('', 'expression-function', '[data-test-expression-function="valueMap"]');
        assert.true(this.value.valueMap.length >= 2);

        await pick('valueMap[0]', 'expression-form', '[data-test-expression-form="field"]');
        await chooseField('valueMap[0].field', 'issue.status');
        await pick('valueMap[1]', 'expression-form', '[data-test-expression-form="object"]');
        assert.deepEqual(this.value.valueMap[1], {});

        await click(`${node('valueMap[1]')} > .workflow-expression-node__slots > [data-test-expression-add]`);
        assert.deepEqual(this.value.valueMap[1], { object: { key: '' } });
        await fillIn(`${node('valueMap[1].object')} [data-test-expression-key="0"]`, 'open');
        await fillIn(`${node('valueMap[1].object.open')} [data-test-expression-literal="string"]`, 'Opened');
        await click(`${node('valueMap[1].object')} > .workflow-expression-node__slots > [data-test-expression-add]`);
        // two keys are written as a plain object, so the node's path loses ".object"
        await fillIn(`${node('valueMap[1]')} [data-test-expression-key="1"]`, 'open');
        assert.dom(`${node('valueMap[1]')} > [data-test-expression-error]`).includesText('already used');
        assert.dom(`${node('valueMap[1]')} [data-test-expression-key="1"]`).hasValue('key');
        await fillIn(`${node('valueMap[1]')} [data-test-expression-key="1"]`, 'closed');
        await fillIn(`${node('valueMap[1].closed')} [data-test-expression-literal="string"]`, 'Closed');
        assert.deepEqual(this.value.valueMap[1], { open: 'Opened', closed: 'Closed' });

        await click(`${node('valueMap[1]')} [data-test-expression-remove="0"]`);
        assert.deepEqual(this.value.valueMap[1], { object: { closed: 'Closed' } });
    });

    test('the preview follows the sample and keeps the last result while the sample is not JSON', async function (assert) {
        this.set('value', { concat: [{ field: 'issue.subject' }, ' / ', { field: 'issue.number' }] });
        await render(template);
        await click('[data-accordion-toggle-section="preview"]');
        assert.dom('[data-test-expression-sample]').hasValue('{\n  "issue": {\n    "subject": "",\n    "number": ""\n  }\n}');
        assert.dom('[data-test-expression-result-value]').includesText('" / "');

        await fillIn('[data-test-expression-sample]', '{"issue": {"subject": "Hello"}}');
        assert.dom('[data-test-expression-result-value]').includesText('Hello / ');
        await fillIn('[data-test-expression-sample]', '{"issue": {"subject": "Bye", "number": 7}}');
        assert.dom('[data-test-expression-result-value]').includesText('Bye / 7');

        await fillIn('[data-test-expression-sample]', '{"issue": ');
        assert.dom('[data-test-expression-result-value]').includesText('Bye / 7', 'the last result stays');
        assert.dom('[data-test-expression-preview]').includesText('Not valid JSON');
        assert.dom('[data-test-expression-preview-note]').includesText("Gaia's dry run");
    });

    test('an error found while evaluating shows at its node', async function (assert) {
        this.set('value', { toDecimal: [{ field: 'issue.number' }] });
        await render(template);
        await click('[data-accordion-toggle-section="preview"]');
        await fillIn('[data-test-expression-sample]', '{"issue": {"number": "12.5"}}');
        assert.dom('[data-test-expression-result-value]').exists();
        await fillIn('[data-test-expression-sample]', '{"issue": {"number": "abc"}}');
        assert.dom('[data-test-expression-result-error]').exists();
        assert.dom('[data-test-expression-error] span').exists('the message is on a node');
    });
});
