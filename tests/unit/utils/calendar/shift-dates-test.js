/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { shiftIssueDates } from 'prometheus/utils/calendar/shift-dates';

module('Unit | Utility | calendar/shift-dates', function () {
	test('both dates move by the same days, so the length is kept', function (assert) {
		assert.deepEqual(shiftIssueDates({ startDate: '2026-11-30', endDate: '2026-12-02' }, 3), { startDate: '2026-12-03', endDate: '2026-12-05' });
		assert.deepEqual(shiftIssueDates({ startDate: '2026-12-01', endDate: '2026-12-01' }, -9), { startDate: '2026-11-22', endDate: '2026-11-22' });
	});

	test('an issue with only an end date moves its end date; only a start date, its start date', function (assert) {
		assert.deepEqual(shiftIssueDates({ startDate: null, endDate: '2026-12-02' }, 2), { endDate: '2026-12-04' });
		assert.deepEqual(shiftIssueDates({ startDate: '2026-12-02', endDate: '' }, -1), { startDate: '2026-12-01' });
	});

	test('a time after the date is kept', function (assert) {
		assert.deepEqual(shiftIssueDates({ startDate: '2026-12-31 09:30:00', endDate: '2027-01-01' }, 1), {
			startDate: '2027-01-01 09:30:00',
			endDate: '2027-01-02'
		});
	});

	test('no dates give null', function (assert) {
		assert.strictEqual(shiftIssueDates({ startDate: null, endDate: 'soon' }, 1), null);
		assert.strictEqual(shiftIssueDates(undefined, 1), null);
	});
});
