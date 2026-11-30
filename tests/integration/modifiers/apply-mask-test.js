/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { fillIn, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { fitToFormat } from 'prometheus/modifiers/apply-mask';
import AclStub from '../stub-services/acl-stub';

module('Integration | Modifier | apply-mask', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders', async function (assert) {
        this.owner.register('service:acl', AclStub);
        await render(hbs`
            <FormFields::FieldText
                @placeholder="subject"
                @label="subject"
                @value="1a2b3c"
                @mask="alpha"
            />
        `);
        assert.dom('input.field-text__input').hasValue('abc');

        await render(hbs`
            <Input
                id='test'
                {{apply-mask "alpha"}}
            />
        `);

        await fillIn('input#test', 'a1b2c3');
        assert.dom('input#test').hasValue('abc');
    });

    const cases = {
        alpha: ['a1 B-2c_', 'a Bc'],
        alphanumeric: ['a1 B-2c_é', 'a1 B2c'],
        email: ['a.b+c-d@e_f g!#', 'a.b+c-d@e_fg'],
    };

    Object.entries(cases).forEach(([mask, [input, expected]]) => {
        test(`${mask} drops disallowed characters on typing and paste`, async function (assert) {
            this.mask = mask;
            await render(hbs`<input id="test" {{apply-mask this.mask}} />`);

            await fillIn('#test', input);
            assert.dom('#test').hasValue(expected, 'typed');

            const el = document.querySelector('#test');
            el.value = '';
            // a paste lands as one input event carrying the whole text
            el.value = input;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            assert.dom('#test').hasValue(expected, 'pasted');
        });
    });

    test('it keeps the caret and fires input so bindings update', async function (assert) {
        await render(hbs`<input id="test" {{apply-mask "alpha"}} />`);
        const el = document.querySelector('#test');
        el.focus();
        el.value = 'ab1cd';
        el.setSelectionRange(3, 3);
        let events = 0;
        el.addEventListener('input', () => events++);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        assert.strictEqual(el.value, 'abcd');
        assert.strictEqual(el.selectionStart, 2);
        assert.ok(events >= 2, 'a corrective input event fired');
    });
    test('a format mask adds the fixed parts and rejects characters that do not fit', async function (assert) {
        this.rejected = 0;
        this.onReject = () => this.rejected++;
        await render(hbs`<input id="test" {{apply-mask "00h 00m" onReject=this.onReject}} />`);

        await fillIn('#test', '0305');
        assert.dom('#test').hasValue('03h 05', 'fixed parts are inserted before the next digit');
        assert.strictEqual(this.rejected, 0);

        await fillIn('#test', '03h x5');
        assert.dom('#test').hasValue('03h 5', 'a letter in a digit slot is dropped');
        assert.strictEqual(this.rejected, 1, 'the field is told');

        await fillIn('#test', '03h');
        assert.dom('#test').hasValue('03h', 'a typed fixed part is accepted as that part');
    });

    test('a character mask tells the field when it drops a character', async function (assert) {
        this.rejected = 0;
        this.onReject = () => this.rejected++;
        await render(hbs`<input id="test" {{apply-mask "alpha" onReject=this.onReject}} />`);
        await fillIn('#test', 'a1');
        assert.strictEqual(this.rejected, 1);
    });

    test('a delete in the middle of a format mask is not a rejection', function (assert) {
        const result = fitToFormat('1h 30m', '00h 00m');
        assert.false(result.rejected, 'the fixed parts left over are skipped silently');
        assert.strictEqual(result.value, '13h 0', 'the digits shift into the slots');
    });

    test('a character the slot does not accept is a rejection', function (assert) {
        assert.true(fitToFormat('1x', '00h 00m').rejected);
    });
});
