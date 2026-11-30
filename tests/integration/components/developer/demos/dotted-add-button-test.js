import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../../stub-services/acl-stub';

module('Integration | Component | developer/demos/dotted-add-button', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.owner.register('service:acl', AclStub);
		this.set('entry', { name: 'dotted-add-button', label: 'Dotted add button', status: 'stable', summary: 's', usedIn: [] });
	});

	test('it shows the button and logs a click', async function (assert) {
		await render(hbs`<Developer::Demos::DottedAddButton @entry={{this.entry}} />`);
		assert.dom('[data-test-dotted-add-button]').exists({ count: 2 });
		assert.dom('[data-demo-dotted-add-button-list] .app-ui-tag').exists({ count: 2 });

		await click('[data-add="demo-watcher"]');
		assert.dom('[data-demo-dotted-add-button-list] .app-ui-tag').exists({ count: 3 });
		assert.dom('[data-event-log-row]').includesText('onClick');
	});
});
