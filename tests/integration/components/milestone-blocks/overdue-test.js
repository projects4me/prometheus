import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | milestone-blocks/overdue', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders', async function (assert) {
        let milestone = {
            name: "Beta",
            status: "overdue"
        }

        this.set('milestone', milestone);

        await render(hbs`
            <MilestoneBlocks::Overdue
                @milestone={{this.milestone}}
            />
        `);

        assert.dom('[data-icon="exclamation-triangle"]').exists();
        assert.dom("[data-milestone-status='overdue']").exists();
        assert.dom("[data-milestone-status='overdue']").hasAttribute('data-test-stat-tile', 'danger');
        assert.dom('[data-test-stat-tile-label]').includesText(' - (');
        assert.dom('[data-test-stat-tile-value]').hasText('Beta');
    });
});
