import { module, test } from 'qunit';
import {
	ALL_DAY_CHIPS,
	TIME_GRID_HOURS,
	WEEK_COLUMNS,
	collapseOverlaps,
	layoutOverlaps,
	plannedSchedule,
	timeGridDays,
	timeLayout,
} from 'prometheus/utils/calendar/time-layout';

function issue(id, start, end = start) {
	return { id: `issue-${id}`, kind: 'issue', number: Number(id), subject: `Subject ${id}`, status: 'new', start, end };
}

const MILESTONE = { id: 'milestone-1', kind: 'milestone', number: null, subject: 'M1', status: null, start: '2026-11-13', end: '2026-11-13' };

const WEEK = timeGridDays('2026-11-11', 7);

function blocksOf(days, date) {
	return days.find((day) => day.date === date).blocks.map((block) => ({
		id: block.event.id,
		start: block.start,
		end: block.end,
		column: block.column,
		columns: block.columns
	}));
}

module('Unit | Utility | calendar/time-layout', function () {
	test('the grid has the working hours 09 to 17 and Monday to Sunday of the week, or the one day', function (assert) {
		assert.deepEqual([...TIME_GRID_HOURS], [9, 10, 11, 12, 13, 14, 15, 16, 17]);
		assert.deepEqual(WEEK, ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15']);
		assert.deepEqual(timeGridDays('2026-11-15', 7)[0], '2026-11-09', 'a Sunday belongs to the week before');
		assert.deepEqual(timeGridDays('2026-11-11', 1), ['2026-11-11']);
	});

	test('estimated issues take their estimate from the window start; a blocked issue starts when its blocker ends, one block per day', function (assert) {
		let events = [issue(1, '2026-11-09', '2026-11-10'), issue(2, '2026-11-09', '2026-11-11')];
		let plan = plannedSchedule(events, { blocksLinks: [{ sourceId: 1, targetId: '2' }], estimates: new Map([['1', 6], [2, 8]]) });
		let days = timeLayout(WEEK, events, plan);

		assert.deepEqual(blocksOf(days, '2026-11-09'), [
			{ id: 'issue-1', start: 9, end: 15, column: 0, columns: 1 },
			{ id: 'issue-2', start: 15, end: 18, column: 0, columns: 1 }
		]);
		assert.deepEqual(blocksOf(days, '2026-11-10'), [{ id: 'issue-2', start: 9, end: 14, column: 0, columns: 1 }]);
		let monday = days[0].blocks.find((block) => block.event.id === 'issue-2');
		let tuesday = days[1].blocks[0];
		assert.deepEqual([monday.startsBefore, monday.endsAfter, tuesday.startsBefore, tuesday.endsAfter], [false, true, true, false]);
	});

	test('without the link both estimated issues start together and sit side by side', function (assert) {
		let events = [issue(1, '2026-11-09', '2026-11-10'), issue(2, '2026-11-09', '2026-11-11')];
		let plan = plannedSchedule(events, { estimates: { 1: 6, 2: 8 } });
		assert.deepEqual(blocksOf(timeLayout(WEEK, events, plan), '2026-11-09'), [
			{ id: 'issue-2', start: 9, end: 17, column: 0, columns: 2 },
			{ id: 'issue-1', start: 9, end: 15, column: 1, columns: 2 }
		]);
	});

	test('an unestimated issue fills its window, so a two-day issue has a full block on each working day', function (assert) {
		let events = [issue(3, '2026-11-12', '2026-11-13')];
		let days = timeLayout(WEEK, events, plannedSchedule(events));
		assert.deepEqual(blocksOf(days, '2026-11-12'), [{ id: 'issue-3', start: 9, end: 18, column: 0, columns: 1 }]);
		assert.deepEqual(blocksOf(days, '2026-11-13'), [{ id: 'issue-3', start: 9, end: 18, column: 0, columns: 1 }]);
		assert.deepEqual(blocksOf(days, '2026-11-14'), [], 'nothing is planned on the weekend');
	});

	test('milestones go in the all-day row of their due day; issues without a plan on each of their days', function (assert) {
		let unplanned = issue(4, '2026-11-10', '2026-11-11');
		let days = timeLayout(WEEK, [MILESTONE, unplanned], new Map());
		assert.deepEqual(
			days.map((day) => day.allDay.map((event) => event.id)),
			[[], ['issue-4'], ['issue-4'], [], ['milestone-1'], [], []]
		);
		assert.ok(days.every((day) => day.blocks.length === 0));
	});

	test('zero and missing estimates are not estimates; links to unknown issues are ignored', function (assert) {
		let events = [issue(5, '2026-11-09')];
		let plan = plannedSchedule(events, { blocksLinks: [{ sourceId: 99, targetId: 5 }, { sourceId: null, targetId: 5 }], estimates: { 5: 0 } });
		assert.strictEqual(plan.get('issue-5').durationHours, 9);
	});

	test('overlaps: the leftmost free column, a shared column count per overlapping group, touching blocks do not overlap', function (assert) {
		let placed = layoutOverlaps([
			{ id: 'a', start: 9, end: 12 },
			{ id: 'b', start: 10, end: 11 },
			{ id: 'c', start: 11, end: 13 },
			{ id: 'd', start: 13, end: 14 },
			{ id: 'e', start: 15, end: 17 },
			{ id: 'f', start: 15, end: 16 },
		]);
		assert.deepEqual(
			placed.map(({ id, column, columns }) => [id, column, columns]),
			[
				['a', 0, 2],
				['b', 1, 2],
				['c', 1, 2],
				['d', 0, 1],
				['e', 0, 2],
				['f', 1, 2],
			],
		);
		assert.deepEqual(layoutOverlaps([]), []);
	});
	test('collapse: a group within the cap keeps its layout and has no chip', function (assert) {
		let { blocks, more } = collapseOverlaps(
			[
				{ id: 'a', start: 9, end: 12 },
				{ id: 'b', start: 10, end: 11 },
				{ id: 'c', start: 13, end: 14 },
			],
			3,
		);
		assert.deepEqual(
			blocks.map(({ id, column, columns }) => [id, column, columns]),
			[
				['a', 0, 2],
				['b', 1, 2],
				['c', 0, 1],
			],
		);
		assert.deepEqual(more, []);
	});

	test('collapse: past the cap the first cap-1 blocks, longest first then by number, and a "+N" chip over the group', function (assert) {
		let event = (number) => ({ number });
		let { blocks, more } = collapseOverlaps(
			[
				{ id: 'a', start: 10, end: 11, event: event(1) },
				{ id: 'b', start: 9, end: 12, event: event(5) },
				{ id: 'c', start: 11, end: 15, event: event(4) },
				{ id: 'd', start: 9, end: 12, event: event(2) },
				{ id: 'e', start: 10, end: 13, event: event(3) },
				{ id: 'f', start: 16, end: 17, event: event(6) },
			],
			3,
		);
		assert.deepEqual(
			blocks.map(({ id, column, columns }) => [id, column, columns]),
			[
				['d', 0, 3],
				['c', 1, 3],
				['f', 0, 1],
			],
			'c (4h) then d (3h, #2 before #5); f is its own group',
		);
		assert.strictEqual(more.length, 1);
		let [chip] = more;
		assert.deepEqual(
			[chip.start, chip.end, chip.column, chip.columns, chip.count],
			[9, 15, 2, 3, 3],
			'the chip spans the group, in the last column',
		);
		assert.deepEqual(
			chip.hidden.map((hidden) => hidden.id),
			['e', 'b', 'a'],
		);
	});

	test('collapse: a cap below two still shows one block and the chip', function (assert) {
		let { blocks, more } = collapseOverlaps(
			[
				{ id: 'a', start: 9, end: 12 },
				{ id: 'b', start: 9, end: 12 },
				{ id: 'c', start: 9, end: 12 },
			],
			1,
		);
		assert.strictEqual(blocks.length, 1);
		assert.strictEqual(more[0].count, 2);
		assert.strictEqual(more[0].columns, 2);
	});

	test('timeLayout caps the overlap columns and the all-day chips, and lists every event of the day', function (assert) {
		let events = [
			...Array.from({ length: 30 }, (_, index) =>
				issue(index + 1, '2026-11-11'),
			),
			MILESTONE,
			{ ...MILESTONE, id: 'milestone-2' },
		];
		let days = timeLayout(WEEK, events, plannedSchedule(events), {
			maxColumns: WEEK_COLUMNS,
			allDayChips: ALL_DAY_CHIPS,
		});
		let wednesday = days.find((day) => day.date === '2026-11-11');
		assert.strictEqual(wednesday.blocks.length, 2);
		assert.deepEqual(
			wednesday.blocks.map((block) => block.event.id),
			['issue-1', 'issue-2'],
			'equal lengths go by number',
		);
		assert.strictEqual(wednesday.more.length, 1);
		assert.deepEqual(
			[wednesday.more[0].start, wednesday.more[0].end, wednesday.more[0].count],
			[9, 18, 28],
		);
		assert.strictEqual(wednesday.events.length, 30);

		let friday = days.find((day) => day.date === '2026-11-13');
		assert.deepEqual(
			friday.allDay.map((event) => event.id),
			['milestone-1'],
		);
		assert.strictEqual(friday.allDayHidden, 2 - 1);
		assert.strictEqual(friday.events.length, 2);

		let uncapped = timeLayout(WEEK, events, plannedSchedule(events)).find(
			(day) => day.date === '2026-11-11',
		);
		assert.strictEqual(uncapped.blocks.length, 30, 'no cap by default');
		assert.deepEqual(uncapped.more, []);
	});
});
