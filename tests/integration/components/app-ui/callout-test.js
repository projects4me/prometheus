import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/callout', function (hooks) {
    setupRenderingTest(hooks);

    test('renders its variant, title and message; danger is announced at once', async function (assert) {
        this.set('variant', 'warning');
        await render(hbs`<AppUi::Callout @variant={{this.variant}} @title="Careful">Body text</AppUi::Callout>`);
        assert.dom('[data-test-callout="warning"]').hasAttribute('role', 'status');
        assert.dom('[data-test-callout-title]').hasText('Careful');
        assert.dom('[data-test-callout-text]').hasText('Body text');

        this.set('variant', 'danger');
        await settled();
        assert.dom('[data-test-callout="danger"]').hasAttribute('role', 'alert');
    });

    test('an unknown variant is info, and there is no title, actions or dismiss by default', async function (assert) {
        await render(hbs`<AppUi::Callout @variant="bogus">Body</AppUi::Callout>`);
        assert.dom('[data-test-callout="info"]').exists();
        assert.dom('[data-test-callout-title]').doesNotExist();
        assert.dom('[data-test-callout-actions]').doesNotExist();
        assert.dom('[data-test-callout-dismiss]').doesNotExist();
    });

    test('shows the actions block and a dismiss button that calls onDismiss', async function (assert) {
        let dismissed = 0;
        this.set('onDismiss', () => dismissed++);
        await render(hbs`<AppUi::Callout @onDismiss={{this.onDismiss}}><:default>Body</:default><:actions><button type="button" data-test-act>Go</button></:actions></AppUi::Callout>`);
        assert.dom('[data-test-callout-actions] [data-test-act]').exists();
        assert.dom('[data-test-callout-dismiss]').hasAttribute('aria-label', 'Dismiss message');
        await click('[data-test-callout-dismiss]');
        assert.strictEqual(dismissed, 1);
    });
});
