/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, blur, focus, fillIn } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';

module('Integration | Component | field-text', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders field text component', async function (assert) {
        this.owner.register('service:acl', AclStub);

        await render(hbs`
            <FormFields::FieldText
                @placeholder="Enter the issue subject .."
                @label="Subject"
                @mask="alpha"
                @message="This field is required"
            />
        `);

        assert.equal(this.element.querySelector('input.field-text__input').placeholder, 'Enter the issue subject ..');
        assert.equal(this.element.querySelector('label').innerText, 'Subject');
        await focus('input.field-text__input');
        await blur('input.field-text__input');
        assert.dom('[data-field-text="message"]').hasText('This field is required');
        assert.dom('[data-field-text="message"]').hasAttribute('role', 'alert');
        assert.dom('input.field-text__input').hasAttribute('aria-invalid', 'true');
    });

    test('the message line is reserved and empty until there is something to say', async function (assert) {
        this.owner.register('service:acl', AclStub);

        await render(hbs`<FormFields::FieldText @label="Subject" @required={{true}} @message="Required" />`);

        assert.dom('[data-field-text="message"]').exists().hasText('');
        assert.dom('[data-field-text="message"]').doesNotHaveAttribute('role');
        assert.dom('input.field-text__input').hasAttribute('aria-invalid', 'false').hasAttribute('aria-required', 'true');
        assert.dom('label').hasAttribute('for', this.element.querySelector('input').id);
    });

    test('help is an info icon next to the label and the counter sits on the label row', async function (assert) {
        this.owner.register('service:acl', AclStub);

        await render(hbs`
            <FormFields::FieldText @label="Name" @info="Shown on the card" @length={{10}} @lengthRequired={{true}} @value="abc" />
        `);

        assert.dom('.field-text__label-row .field-text__info').exists();
        assert.dom('.field-text__label-row .field-text__count').hasText('3/10');
    });

    test('a format mask shows its pattern as a ghost and says so when a character is rejected', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.value = '';

        await render(hbs`<FormFields::FieldText @label="Duration" @mask="00h 00m" @value={{this.value}} />`);

        assert.dom('[data-field-text="ghost"]').hasText('00h 00m');
        await fillIn('input.field-text__input', '3x');
        assert.dom('[data-field-text="message"]').hasText('That character is not allowed here');
    });
});
