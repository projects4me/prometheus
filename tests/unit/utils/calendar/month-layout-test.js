import { module, test } from 'qunit';
import { layoutWeek, monthLayout, monthWeeks } from 'prometheus/utils/calendar/month-layout';

function event(id, start, end = start) {
	return { id, kind: 'issue', start, end };
}

// The week of Monday 23 to Sunday 29 November 2026
const WEEK = monthWeeks('2026-11-15')[4].days;

function summary(layout) {
	return layout.segments.map((segment) => [segment.event.id, segment.lane, segment.column, segment.span]);
}

module('Unit | Utility | calendar/month-layout', function () {
	test('the month grid is six weeks of seven days, Monday first, marking the month and today', function (assert) {
		let weeks = monthWeeks('2026-11-15', '2026-11-28');
		assert.strictEqual(weeks.length, 6);
		assert.deepEqual(
			weeks.map((week) => week.key),
			['2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']
		);
		assert.deepEqual(weeks[0].days[0], { date: '2026-10-26', day: 26, column: 1, inMonth: false, isToday: false });
		assert.deepEqual(weeks[0].days[6], { date: '2026-11-01', day: 1, column: 7, inMonth: true, isToday: false });
		assert.true(weeks[4].days[5].isToday, 'Saturday 28 November is today');
		assert.strictEqual(weeks.flatMap((week) => week.days).filter((day) => day.isToday).length, 1);
	});

	test('a single-day event is one bar of one day in the first lane', function (assert) {
		let layout = layoutWeek(WEEK, [event('a', '2026-11-24')]);
		assert.deepEqual(summary(layout), [['a', 0, 2, 1]]);
		assert.false(layout.segments[0].startsBefore);
		assert.false(layout.segments[0].endsAfter);
	});

	test('a multi-day event spans its days and keeps its lane', function (assert) {
		let layout = layoutWeek(WEEK, [event('a', '2026-11-24'), event('b', '2026-11-24', '2026-11-26'), event('c', '2026-11-25')]);
		// b is longer, so it takes lane 0 on Tuesday; a goes to lane 1; c on Wednesday finds lane 1 free
		assert.deepEqual(summary(layout), [
			['b', 0, 2, 3],
			['a', 1, 2, 1],
			['c', 1, 3, 1]
		]);
	});

	test('an event that crosses a week ends at the row edge and continues on the next row', function (assert) {
		let weeks = monthLayout('2026-11-15', [event('a', '2026-11-27', '2026-12-02')]);
		let thisWeek = weeks[4].segments;
		let nextWeek = weeks[5].segments;
		assert.deepEqual(
			thisWeek.map((segment) => [segment.column, segment.span, segment.startsBefore, segment.endsAfter]),
			[[5, 3, false, true]]
		);
		assert.deepEqual(
			nextWeek.map((segment) => [segment.column, segment.span, segment.startsBefore, segment.endsAfter]),
			[[1, 3, true, false]]
		);
	});

	test('three events on a day all show; the fourth turns the last lane into "+N more"', function (assert) {
		let three = layoutWeek(WEEK, [event('a', '2026-11-27'), event('b', '2026-11-27'), event('c', '2026-11-27')]);
		assert.strictEqual(three.segments.length, 3);
		assert.strictEqual(three.days[4].hiddenCount, 0);

		let four = layoutWeek(WEEK, [
			event('a', '2026-11-27'),
			event('b', '2026-11-27'),
			event('c', '2026-11-27'),
			event('d', '2026-11-27')
		]);
		assert.deepEqual(
			four.segments.map((segment) => segment.event.id),
			['a', 'b'],
			'two lanes show and the third holds +N more'
		);
		assert.strictEqual(four.days[4].hiddenCount, 2);
		assert.deepEqual(
			four.days[4].events.map((item) => item.id),
			['a', 'b', 'c', 'd'],
			'the day still lists every event for the popover'
		);
		assert.strictEqual(four.days[3].hiddenCount, 0, 'the other days hide nothing');
	});

	test('a bar hidden on a crowded day is split around it', function (assert) {
		let layout = layoutWeek(WEEK, [
			event('long', '2026-11-23', '2026-11-27'),
			event('x', '2026-11-25'),
			event('y', '2026-11-25'),
			event('z', '2026-11-25')
		]);
		// long is lane 0, x 1, y 2, z 3: Wednesday shows two lanes and "+2 more"
		assert.strictEqual(layout.days[2].hiddenCount, 2);
		assert.deepEqual(summary(layout), [
			['long', 0, 1, 5],
			['x', 1, 3, 1]
		]);

		let lane2 = layoutWeek(WEEK, [
			event('a', '2026-11-23', '2026-11-27'),
			event('b', '2026-11-23', '2026-11-27'),
			event('c', '2026-11-23', '2026-11-27'),
			event('d', '2026-11-25')
		]);
		assert.deepEqual(
			lane2.segments
				.filter((segment) => segment.event.id === 'c')
				.map((segment) => [segment.column, segment.span, segment.startsBefore, segment.endsAfter]),
			[
				[1, 2, false, true],
				[4, 2, true, false]
			],
			'the third-lane bar shows on Monday–Tuesday and Thursday–Friday'
		);
		assert.strictEqual(lane2.days[2].hiddenCount, 2);
	});

	test('a day with three events but one past the last lane still shows "+N more"', function (assert) {
		// a, b and c fill lanes 0-2 on Monday–Tuesday; d starts Tuesday in lane 3 and runs to Wednesday
		let layout = layoutWeek(WEEK, [
			event('a', '2026-11-23', '2026-11-24'),
			event('b', '2026-11-23', '2026-11-24'),
			event('c', '2026-11-23', '2026-11-24'),
			event('d', '2026-11-24', '2026-11-25')
		]);
		assert.strictEqual(layout.days[1].hiddenCount, 2, 'Tuesday has four events: two show');
		assert.strictEqual(layout.days[2].hiddenCount, 1, 'Wednesday has only d, in lane 3: it hides behind +1 more');
	});

	test('events outside the week and without dates are left out', function (assert) {
		let weeks = monthLayout('2026-11-15', [event('a', '2026-12-20'), { id: 'b', start: null, end: null }, null]);
		assert.strictEqual(weeks.flatMap((week) => week.segments).length, 0);
	});
});
