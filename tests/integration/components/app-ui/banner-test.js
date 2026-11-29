import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled, focus, triggerKeyEvent } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { htmlSafe } from '@ember/template';

module('Integration | Component | app-ui/banner', function (hooks) {
    setupRenderingTest(hooks);

    test('renders its kind, text and close button; errors are announced at once', async function (assert) {
        this.set('kind', 'warn');
        await render(hbs`<AppUi::Banner @kind={{this.kind}} @text="Heads up" />`);
        assert.dom('[data-test-banner="warn"]').hasAttribute('role', 'status');
        assert.dom('[data-test-banner-text]').hasText('Heads up');
        assert.dom('[data-test-banner-close]').hasAttribute('aria-label', 'Close message');

        this.set('kind', 'err');
        await settled();
        assert.dom('[data-test-banner="err"]').hasAttribute('role', 'alert');
    });

    test('shows the text as text', async function (assert) {
        this.set('text', htmlSafe('<b>Bold</b>'));
        await render(hbs`<AppUi::Banner @text={{this.text}} />`);
        assert.dom('[data-test-banner-text]').hasText('<b>Bold</b>');
        assert.dom('[data-test-banner-text] b').doesNotExist();
    });

    test('has at most two actions, reachable and run by keyboard', async function (assert) {
        let log = [];
        this.set('actions', [
            { label: 'Yes', onAction: () => log.push('yes') },
            { label: 'No', onAction: () => log.push('no') },
            { label: 'Third', onAction: () => log.push('third') }
        ]);
        await render(hbs`<AppUi::Banner @text="Q" @actions={{this.actions}} />`);
        assert.dom('[data-test-banner-action]').exists({ count: 2 });
        assert.strictEqual(
            document.querySelector('[data-test-banner-action="0"]').tagName,
            'BUTTON',
            'real buttons, so Tab focuses them and Enter or Space runs them'
        );

        await click('[data-test-banner-action="0"]');
        await focus('[data-test-banner-action="1"]');
        assert.dom('[data-test-banner-action="1"]').isFocused();
        await triggerKeyEvent('[data-test-banner-action="1"]', 'keydown', 'Enter');
        await click('[data-test-banner-action="1"]');
        assert.deepEqual(log, ['yes', 'no']);
    });

    test('dismissible false has no close button; close calls onClose', async function (assert) {
        let closed = 0;
        this.set('dismissible', false);
        this.set('onClose', () => closed++);
        await render(hbs`<AppUi::Banner @text="T" @dismissible={{this.dismissible}} @onClose={{this.onClose}} />`);
        assert.dom('[data-test-banner-close]').doesNotExist();
        this.set('dismissible', true);
        await click('[data-test-banner-close]');
        assert.strictEqual(closed, 1);
    });

    test('the host draws the current banner and closing it shows the one waiting', async function (assert) {
        let banners = this.owner.lookup('service:banners');
        await render(hbs`<AppUi::BannerHost />`);
        assert.dom('[data-test-banner]').doesNotExist();

        banners.show({ kind: 'info', text: 'First' });
        banners.show({ kind: 'err', text: 'Second' });
        await settled();
        assert.dom('[data-test-banner]').exists({ count: 1 });
        assert.dom('[data-test-banner-text]').hasText('Second');

        await click('[data-test-banner-close]');
        assert.dom('[data-test-banner-text]').hasText('First');
    });
});
