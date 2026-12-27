import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | integration/connector-card', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.connector = {
			key: 'github',
			name: 'GitHub',
			version: '1',
			authTypes: ['github_app'],
			operations: [{ name: 'a' }, { name: 'b' }, { name: 'c' }],
			triggers: [{ eventType: 'push' }, { eventType: 'tag' }]
		};
		this.select = () => {};
	});

	test('shows the name, version, auth types and at most four capabilities', async function (assert) {
		await render(hbs`<Integration::ConnectorCard @connector={{this.connector}} @onSelect={{this.select}} />`);
		assert.dom('[data-test-connector-card="github"]').includesText('GitHub');
		assert.dom('[data-test-connector-card]').includesText('v1');
		assert.dom('[data-test-connector-card]').includesText('github_app');
		assert.dom('.app-ui-tag').exists({ count: 5 }, 'four capabilities and the "+1" tag');
	});

	test('the whole card selects the connector', async function (assert) {
		let chosen;
		this.select = (connector) => (chosen = connector);
		await render(hbs`<Integration::ConnectorCard @connector={{this.connector}} @onSelect={{this.select}} />`);
		await click('[data-test-connector-card]');
		assert.strictEqual(chosen.key, 'github');
	});
});
