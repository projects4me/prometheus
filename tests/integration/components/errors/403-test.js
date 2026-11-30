import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | errors/403', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders the access denied message with a way back', async function (assert) {
        await render(hbs`<Errors::403 />`);

        assert.dom('[data-test-error-page-title]').hasText("You don't have access to this page");
        assert.dom('[data-test-error-page-text]').includesText("Your role can't open this page");
        assert.dom('[data-test-error-back]').hasText('Go back');
    });
});
