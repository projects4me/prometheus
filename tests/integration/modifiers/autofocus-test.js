/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../stub-services/acl-stub';

module('Integration | Modifier | autofocus', function (hooks) {
    setupRenderingTest(hooks);

    test('Attach autofocus modifier to a Text field component', async function (assert) {
        this.owner.register('service:acl', AclStub);
        let focus = true;

        this.set('focus', focus);
        await render(hbs`
            <FormFields::FieldText
                @focus={{this.focus}}
                {{autofocus}}
            />
        `);
        await settled();
        let input = document.querySelector('input.field-text__input');
        assert.strictEqual(document.activeElement, input, 'Field is focused');
        
    });
});
