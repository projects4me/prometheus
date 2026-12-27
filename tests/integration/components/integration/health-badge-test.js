import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | integration/health-badge', function (hooks) {
	setupRenderingTest(hooks);

	test('each status has its label and variant', async function (assert) {
		const cases = { active: ['Active', 'success'], needs_attention: ['Needs attention', 'warning'], paused: ['Paused', 'default'], disabled: ['Disabled', 'danger'] };
		for (const [status, [label, variant]] of Object.entries(cases)) {
			this.status = status;
			await render(hbs`<Integration::HealthBadge @status={{this.status}} />`);
			assert.dom('[data-test-health-badge]').includesText(label);
			assert.dom('.app-ui-tag').hasClass(`app-ui-tag-${variant}`, status);
		}
	});

	test('an unknown status counts as paused', async function (assert) {
		await render(hbs`<Integration::HealthBadge @status="weird" />`);
		assert.dom('[data-test-health-badge]').hasAttribute('data-status', 'paused');
	});

	test('the circuit dot shows only when the circuit is open', async function (assert) {
		this.circuit = 'closed';
		await render(hbs`<Integration::HealthBadge @status="active" @circuitState={{this.circuit}} />`);
		assert.dom('[data-test-health-circuit-open]').doesNotExist();
		this.set('circuit', 'open');
		assert.dom('[data-test-health-circuit-open]').exists();
	});
});
