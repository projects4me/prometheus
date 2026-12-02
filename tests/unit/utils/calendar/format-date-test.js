import { module, test } from 'qunit';
import { formatCalendarDate } from 'prometheus/utils/calendar/format-date';

module('Unit | Utility | calendar/format-date', function () {
	test('formats the calendar date itself, whatever the time zone', function (assert) {
		assert.strictEqual(formatCalendarDate('en-us', '2026-11-09', { weekday: 'long' }), 'Monday');
		assert.strictEqual(formatCalendarDate('en-us', '2026-01-01', { day: 'numeric', month: 'short', year: 'numeric' }), 'Jan 1, 2026');
	});
});
