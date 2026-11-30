/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';

module('Integration | Component | form-fields/field-text-area', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders text area component', async function (assert) {
        this.owner.register('service:acl', AclStub);

        await render(hbs`
            <FormFields::FieldTextArea
                @placeholder="Enter the subject .."
                @data-field="issue.subject"
                @label="Subject"
            />
        `);

        assert.dom('div[data-field="issue.subject"]').exists();
        assert.dom('label').hasText('Subject');
        assert.equal(this.element.querySelector('textarea.field-text-area__input').placeholder, 'Enter the subject ..');

    });

    test('it grows by default, can opt out, and has a reserved message line', async function (assert) {
        this.owner.register('service:acl', AclStub);

        await render(hbs`<FormFields::FieldTextArea @label="Notes" @info="Anything" @data-field="a.b" />`);
        assert.dom('textarea').hasClass('is-grow');
        assert.dom('[data-field-text="message"]').exists();
        assert.dom('.field-text-area__info').exists();

        await render(hbs`<FormFields::FieldTextArea @label="Notes" @grow={{false}} />`);
        assert.dom('textarea').doesNotHaveClass('is-grow');
    });
});
