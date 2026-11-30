import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/stat-tile', function (hooks) {
    setupRenderingTest(hooks);

    test('renders label, value and tone; unknown tones are accent', async function (assert) {
        await render(hbs`<AppUi::StatTile @tone="ok" @icon="tasks" @label="Open" @value="12" />`);
        assert.dom('[data-test-stat-tile="ok"]').exists();
        assert.dom('[data-test-stat-tile-label]').hasText('Open').hasAttribute('title', 'Open');
        assert.dom('[data-test-stat-tile-value]').hasText('12');

        await render(hbs`<AppUi::StatTile @tone="nope" @label="Open" @value="1" />`);
        assert.dom('[data-test-stat-tile="accent"]').exists();
    });

    test('draws a progress bar only for a numeric progress, clamped to 0..100', async function (assert) {
        await render(hbs`<AppUi::StatTile @label="a" @value="1" />`);
        assert.dom('[data-test-progress]').doesNotExist();

        await render(hbs`<AppUi::StatTile @label="a" @value="1" @progress={{150}} @progressVariant="done" />`);
        assert.dom('[data-test-progress="done"]').hasAttribute('aria-valuenow', '100');

        await render(hbs`<AppUi::StatTile @label="a" @value="1" @progress={{-5}} />`);
        assert.dom('[data-test-progress="default"]').hasAttribute('aria-valuenow', '0');
    });
});
