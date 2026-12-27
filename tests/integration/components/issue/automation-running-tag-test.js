import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | issue/automation-running-tag', function (hooks) {
	setupRenderingTest(hooks);

	test('it renders nothing without active runs', async function (assert) {
		this.runs = [];
		await render(hbs`<Issue::AutomationRunningTag @runs={{this.runs}} />`);
		assert.dom('[data-test-automation-running]').doesNotExist();
	});

	test('it says "Automation running" for one run', async function (assert) {
		this.runs = [{ id: 'r1', workflowId: 'w1' }];
		await render(hbs`<Issue::AutomationRunningTag @runs={{this.runs}} />`);
		assert.dom('[data-test-automation-running-link]').hasText('Automation running');
	});

	test('it counts several runs', async function (assert) {
		this.runs = [{ id: 'r1', workflowId: 'w1' }, { id: 'r2', workflowId: 'w1' }];
		await render(hbs`<Issue::AutomationRunningTag @runs={{this.runs}} />`);
		assert.dom('[data-test-automation-running-link]').hasText('2 automations running');
	});

	test('it says "Automation running" for one run without a workflow', async function (assert) {
		this.runs = [{ id: 'r1', workflowId: null }];
		await render(hbs`<Issue::AutomationRunningTag @runs={{this.runs}} />`);
		assert.dom('[data-test-automation-running-link]').hasText('Automation running');
	});
});
