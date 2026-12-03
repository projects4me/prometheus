import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../stub-services/current-user-stub';

module('Integration | Component | docs/version-banner', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:currentUser', CurrentUserStub);
    });

    test('shows the title, the author and Back to current', async function (assert) {
        let backed = 0;
        this.set('back', () => backed++);
        await render(hbs`<Docs::VersionBanner @title="Yesterday draft" @author="Jane Writer" @date="2026-12-01 10:00:00" @onBack={{this.back}} />`);
        assert.dom('[data-test-docs-version-banner-title]').hasText('Yesterday draft');
        assert.dom('[data-test-docs-version-banner-meta]').includesText('Jane Writer');
        assert.dom('[data-test-docs-version-compare]').doesNotExist('Compare shows only when wired');
        await click('[data-test-docs-version-back]');
        assert.strictEqual(backed, 1);
    });

    test('Compare calls onCompare and the restore slot is rendered', async function (assert) {
        let compared = 0;
        this.set('compare', () => compared++);
        await render(hbs`
            <Docs::VersionBanner @title="v" @author="a" @date="2026-12-01 10:00:00" @onBack={{this.compare}} @onCompare={{this.compare}}>
              <:restore><button type="button" data-test-slot>Restore</button></:restore>
            </Docs::VersionBanner>`);
        await click('[data-test-docs-version-compare]');
        assert.strictEqual(compared, 1);
        assert.dom('[data-test-slot]').exists();
    });
});
