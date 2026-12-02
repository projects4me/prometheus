import { module, test } from 'qunit';
import { eventTotals } from 'prometheus/utils/calendar/counts';

module('Unit | Utility | calendar/counts', function () {
	test('counts distinct issues and milestones', function (assert) {
		let events = [
			{ id: '1', kind: 'issue' },
			{ id: '1', kind: 'issue' },
			{ id: '2', kind: 'issue' },
			{ id: 'milestone-1', kind: 'milestone' },
			{ id: 'milestone-2', kind: 'milestone' },
			{ kind: 'issue' }
		];
		assert.deepEqual(eventTotals(events), { issues: 2, milestones: 2 });
	});

	test('no events is zero', function (assert) {
		assert.deepEqual(eventTotals([]), { issues: 0, milestones: 0 });
		assert.deepEqual(eventTotals(null), { issues: 0, milestones: 0 });
	});
});
