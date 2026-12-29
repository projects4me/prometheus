import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | developer/demos/value-map-table', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.set('entry', { name: 'value-map-table', label: 'Value map table', status: 'experimental', summary: 's', usedIn: [] });
	});

	test('it shows the rows and the tree they save as, and removing a row changes the tree', async function (assert) {
		await render(hbs`<Developer::Demos::ValueMapTable @entry={{this.entry}} />`);
		assert.dom('[data-mapping-row]').exists({ count: 2 });
		assert.dom('[data-demo-value-map-json]').includesText('"valueMap"');

		await click('[data-mapping-row="1"] [data-remove-row]');
		assert.dom('[data-mapping-row]').exists({ count: 1 });
		assert.dom('[data-demo-value-map-json]').includesText('"object"');
		assert.dom('[data-event-log-row]').includesText('onChange');
	});
});
