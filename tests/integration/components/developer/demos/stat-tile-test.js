import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/stat-tile', function (hooks) {
    setupRenderingTest(hooks);

    test('shows the tile, every tone, every progress variant and the chart', async function (assert) {
        this.set('entry', { name: 'stat-tile', label: 'StatTile', status: 'experimental', summary: 's', usedIn: [] });
        await render(hbs`<Developer::Demos::StatTile @entry={{this.entry}} />`);
        assert.dom('[data-test-demo-stat-tile] [data-test-stat-tile]').exists();
        assert.dom('[data-test-demo-stat-tile-tone]').exists({ count: 5 });
        assert.dom('[data-test-demo-progress]').exists({ count: 4 });
        assert.dom('canvas').exists();
    });
});
