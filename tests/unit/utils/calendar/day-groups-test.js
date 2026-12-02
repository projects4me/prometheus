/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { defaultSegment, filterEvents, groupByStatus, partitionDay } from 'prometheus/utils/calendar/day-groups';

const DAY = '2026-12-17';

function event(id, start, end, extra = {}) {
	return { id: `issue-${id}`, kind: 'issue', number: id, subject: `Subject ${id}`, status: 'new', start, end, ...extra };
}

module('Unit | Utility | calendar/day-groups', function () {
	test('partitionDay puts every event in exactly one segment', function (assert) {
		let events = [
			event(1, DAY, DAY),
			event(2, '2026-12-10', DAY),
			event(3, DAY, '2026-12-20'),
			event(4, '2026-12-01', '2026-12-30'),
			{ id: 'milestone-1', kind: 'milestone', number: null, subject: 'M', status: null, start: DAY, end: DAY }
		];
		let parts = partitionDay(events, DAY);
		assert.deepEqual(parts.due.map((e) => e.id), ['issue-1', 'issue-2', 'milestone-1'], 'ends that day, milestones included');
		assert.deepEqual(parts.starts.map((e) => e.id), ['issue-3'], 'starts that day and ends later');
		assert.deepEqual(parts.ongoing.map((e) => e.id), ['issue-4']);
		assert.strictEqual(parts.due.length + parts.starts.length + parts.ongoing.length, events.length);
	});

	test('partitionDay copes with no events', function (assert) {
		assert.deepEqual(partitionDay(undefined, DAY), { due: [], starts: [], ongoing: [] });
	});

	test('defaultSegment is Due today, or the first segment with events', function (assert) {
		assert.strictEqual(defaultSegment({ due: [1], starts: [2], ongoing: [] }), 'due');
		assert.strictEqual(defaultSegment({ due: [], starts: [2], ongoing: [3] }), 'starts');
		assert.strictEqual(defaultSegment({ due: [], starts: [], ongoing: [3] }), 'ongoing');
		assert.strictEqual(defaultSegment({ due: [], starts: [], ongoing: [] }), 'due');
	});

	test('filterEvents matches the number or the subject, ignoring case, spaces and a leading #', function (assert) {
		let events = [event(4710, DAY, DAY, { subject: 'Fix Login' }), event(12, DAY, DAY, { subject: 'Other 4710' }), event(5, DAY, DAY)];
		assert.deepEqual(filterEvents(events, '#4710').map((e) => e.number), [4710, 12]);
		assert.deepEqual(filterEvents(events, ' login ').map((e) => e.number), [4710]);
		assert.deepEqual(filterEvents(events, 'zzz'), []);
		assert.strictEqual(filterEvents(events, '  ').length, 3, 'blank keeps all');
		assert.strictEqual(filterEvents(events, null).length, 3);
	});

	test('filterEvents copes with a milestone (no number)', function (assert) {
		let milestone = { id: 'milestone-1', kind: 'milestone', number: null, subject: 'Release', start: DAY, end: DAY };
		assert.deepEqual(filterEvents([milestone], 'rel'), [milestone]);
		assert.deepEqual(filterEvents([milestone], '1'), []);
	});

	test('groupByStatus follows the project order, unknown statuses last, milestones first', function (assert) {
		let events = [
			event(1, DAY, DAY, { status: 'done' }),
			event(2, DAY, DAY, { status: 'custom' }),
			event(3, DAY, DAY, { status: 'new' }),
			event(4, DAY, DAY, { status: 'done' }),
			{ id: 'milestone-1', kind: 'milestone', number: null, subject: 'M', status: null, start: DAY, end: DAY }
		];
		let groups = groupByStatus(events, ['new', 'in_progress', 'done']);
		assert.deepEqual(groups.map((g) => g.status), [null, 'new', 'done', 'custom']);
		assert.deepEqual(groups[2].events.map((e) => e.number), [1, 4]);
	});

	test('groupByStatus without an order keeps the order the statuses are met in', function (assert) {
		let groups = groupByStatus([event(1, DAY, DAY, { status: 'b' }), event(2, DAY, DAY, { status: 'a' })]);
		assert.deepEqual(groups.map((g) => g.status), ['b', 'a']);
		assert.deepEqual(groupByStatus([]), []);
	});
});
