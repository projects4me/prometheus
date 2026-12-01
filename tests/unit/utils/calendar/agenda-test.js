import { module, test } from 'qunit';
import { agendaRows } from 'prometheus/utils/calendar/agenda';

module('Unit | Utility | calendar/agenda', function () {
	test('rows are ordered by their listed day, then as given, whatever the input order', function (assert) {
		let events = [
			{ id: 'a', start: '2026-11-02', end: '2026-11-02' },
			{ id: 'b', start: '2026-10-28', end: '2026-11-03' },
			{ id: 'c', start: '2026-11-02', end: '2026-11-04' },
			{ id: 'd', start: '2026-11-01', end: '2026-11-01' }
		];
		let rows = agendaRows('2026-11-15', events);
		assert.deepEqual(
			rows.map((row) => [row.event.id, row.date]),
			[
				['b', '2026-11-01'],
				['d', '2026-11-01'],
				['a', '2026-11-02'],
				['c', '2026-11-02']
			]
		);
	});

	test('events outside the month are left out', function (assert) {
		let events = [
			{ id: 'before', start: '2026-10-01', end: '2026-10-31' },
			{ id: 'after', start: '2026-12-01', end: '2026-12-02' }
		];
		assert.deepEqual(agendaRows('2026-11-15', events), []);
	});

	test('odd input gives no rows instead of throwing', function (assert) {
		assert.deepEqual(agendaRows('2026-11-15', null), []);
		assert.deepEqual(agendaRows('2026-11-15', undefined), []);
		assert.deepEqual(agendaRows('not a date', [{ id: 'a', start: '2026-11-02', end: '2026-11-02' }]), []);
		assert.deepEqual(agendaRows('2026-11-15', [null, {}, { id: 'a', start: '2026-11-02' }, { id: 'b', end: '2026-11-02' }]), []);
	});
});
