import { module, test } from 'qunit';
import { eventTint } from 'prometheus/utils/calendar/status-tint';

module('Unit | Utility | calendar/status-tint', function () {
	test('a status token tint per known status, milestone for milestones, neutral otherwise', function (assert) {
		assert.strictEqual(eventTint({ kind: 'issue', status: 'in_progress' }), 'in-progress');
		assert.strictEqual(eventTint({ kind: 'issue', status: 'complete' }), 'done');
		assert.strictEqual(eventTint({ kind: 'issue', status: 'custom' }), 'neutral');
		assert.strictEqual(eventTint({ kind: 'milestone', status: 'done' }), 'milestone');
		assert.strictEqual(eventTint(null), 'neutral');
	});
});
