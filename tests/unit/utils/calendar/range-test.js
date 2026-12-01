import { module, test } from 'qunit';
import { addDays, mondayOf, normalizeView, toCalendarDate, today, visibleRange } from 'prometheus/utils/calendar/range';

module('Unit | Utility | calendar/range', function () {
	test('the month view covers six full weeks, Monday first, overlapping the months around it', function (assert) {
		// November 2026 starts on a Sunday: the grid starts on Monday 26 October
		assert.deepEqual(visibleRange('month', '2026-11-15'), {
			view: 'month',
			date: '2026-11-15',
			first: '2026-10-26',
			last: '2026-12-06'
		});
	});

	test('a month that starts on a Monday starts on its 1st', function (assert) {
		// June 2026 starts on a Monday
		let range = visibleRange('month', '2026-06-30');
		assert.strictEqual(range.first, '2026-06-01');
		assert.strictEqual(range.last, '2026-07-12');
	});

	test('the month view crosses the year end', function (assert) {
		let range = visibleRange('month', '2027-01-01');
		assert.strictEqual(range.first, '2026-12-28');
		assert.strictEqual(range.last, '2027-02-07');
	});

	test('the week view is Monday to Sunday of the date', function (assert) {
		assert.deepEqual(visibleRange('week', '2026-12-02'), { view: 'week', date: '2026-12-02', first: '2026-11-30', last: '2026-12-06' });
		let sunday = visibleRange('week', '2026-12-06');
		assert.strictEqual(sunday.first, '2026-11-30', 'a Sunday belongs to the week before it');
		assert.strictEqual(sunday.last, '2026-12-06');
	});

	test('the day view is the date itself', function (assert) {
		assert.deepEqual(visibleRange('day', '2028-02-29'), { view: 'day', date: '2028-02-29', first: '2028-02-29', last: '2028-02-29' });
	});

	test('an unknown view is the month view', function (assert) {
		assert.strictEqual(visibleRange('year', '2026-11-15').view, 'month');
		assert.strictEqual(normalizeView(undefined), 'month');
		assert.strictEqual(normalizeView('week'), 'week');
	});

	test('a date that is not a calendar date throws', function (assert) {
		assert.throws(() => visibleRange('month', '2026-02-30'));
	});

	test('calendar dates are read from the text, never through a time zone', function (assert) {
		assert.strictEqual(toCalendarDate('2026-11-30'), '2026-11-30');
		assert.strictEqual(toCalendarDate('2026-11-30 23:30:00'), '2026-11-30');
		assert.strictEqual(toCalendarDate('2026-12-01T00:30:00+14:00'), '2026-12-01');
		assert.strictEqual(toCalendarDate('2026-12-01T00:00:00Z'), '2026-12-01');
		assert.strictEqual(toCalendarDate('2027-02-29'), null, 'not a leap year');
		assert.strictEqual(toCalendarDate('30/11/2026'), null);
		assert.strictEqual(toCalendarDate(''), null);
		assert.strictEqual(toCalendarDate(null), null);
	});

	test('days are added across months, years and DST changes', function (assert) {
		assert.strictEqual(addDays('2026-03-28', 2), '2026-03-30');
		assert.strictEqual(addDays('2026-10-24', 2), '2026-10-26');
		assert.strictEqual(addDays('2026-12-31', 1), '2027-01-01');
		assert.strictEqual(addDays('2026-03-01', -1), '2026-02-28');
		assert.strictEqual(mondayOf('2026-11-01'), '2026-10-26');
		assert.strictEqual(mondayOf('2026-11-30'), '2026-11-30');
	});

	test('today is the local calendar date', function (assert) {
		assert.strictEqual(today(new Date(2026, 11, 2, 23, 59)), '2026-12-02');
		assert.strictEqual(today(new Date(2026, 0, 1, 0, 0)), '2026-01-01');
	});
});
