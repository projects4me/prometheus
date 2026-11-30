import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | errors/404', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders', async function (assert) {
        await render(hbs`<Errors::404 />`);

        assert.dom('[data-test-error-page-title]').hasText("We couldn't find that page");
        assert.dom('[data-test-error-dashboard]').hasText('Go to dashboard');
    });
});
