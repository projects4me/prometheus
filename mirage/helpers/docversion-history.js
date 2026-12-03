import * as dates from 'prometheus/utils/date';

const stamp = (daysAgo, time) => `${dates.format(dates.subtract(dates.now(), daysAgo, 'days'), 'YYYY-MM-DD')} ${time}`;

/**
 * Creates a realistic history for one doc over several days: auto versions, named versions, one checkpoint
 * and one restore that points at the first named version.
 *
 * @param {Object} server the Mirage server
 * @param {String} docId
 * @returns Array the created versions, oldest first
 */
export default function createDocHistory(server, docId) {
	let create = (attrs) => server.create('docversion', { docId, ...attrs });
	let auto1 = create({ kind: 'auto', dateCreated: stamp(6, '09:15:00') });
	let named1 = create({ kind: 'named', name: 'First draft', dateCreated: stamp(5, '16:40:00') });
	let auto2 = create({ kind: 'auto', dateCreated: stamp(4, '11:05:00') });
	let named2 = create({ kind: 'named', name: 'Reviewed by the team', dateCreated: stamp(3, '14:30:00') });
	let checkpoint = create({ kind: 'checkpoint', dateCreated: stamp(2, '10:00:00') });
	let restore = create({ kind: 'restore', restoredFromId: named1.id, dateCreated: stamp(1, '08:20:00') });
	return [auto1, named1, auto2, named2, checkpoint, restore];
}
