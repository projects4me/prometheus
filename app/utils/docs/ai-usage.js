/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

const num = (value) => Number(value) || 0;

/**
 * Keeps the rows of a run kind
 *
 * @method filterKind
 * @param {Array} rows
 * @param {String} kind all, asked or proactive
 * @returns {Array}
 */
export function filterKind(rows, kind = 'all') {
	return kind === 'all' ? [...rows] : rows.filter((row) => row.runKind === kind);
}

/**
 * Totals of rows. `optedOutNow` is a current value of a doc, so the latest row of each doc counts once and
 * the docs are added; rows are never summed for it.
 *
 * @method summarise
 * @param {Array} rows
 * @returns {Object}
 */
export function summarise(rows) {
	let sum = (field) => rows.reduce((total, row) => total + num(row[field]), 0);
	let accepted = sum('accepted');
	let edited = sum('edited');
	let rejected = sum('rejected');
	let expired = sum('expired');
	let acceptedAll = accepted + edited;
	let decided = acceptedAll + rejected + expired;

	let latest = new Map();
	for (let row of rows) {
		let seen = latest.get(row.docId);
		if (!seen || String(row.day) >= String(seen.day)) {
			latest.set(row.docId, row);
		}
	}
	let optedOutNow = [...latest.values()].reduce((total, row) => total + num(row.optedOutNow), 0);

	return {
		runs: sum('runs'),
		accepted: acceptedAll,
		edited,
		rejected,
		expired,
		decided,
		acceptance: decided ? acceptedAll / decided : null,
		editedShare: acceptedAll ? edited / acceptedAll : null,
		optOuts: sum('optOuts'),
		optedOutNow
	};
}

function group(rows, field) {
	let groups = new Map();
	for (let row of rows) {
		let key = row[field];
		if (!groups.has(key)) {
			groups.set(key, []);
		}
		groups.get(key).push(row);
	}
	return [...groups.entries()]
		.sort(([a], [b]) => String(a).localeCompare(String(b), undefined, { numeric: true }))
		.map(([key, items]) => ({ [field]: key, rows: items, summary: summarise(items) }));
}

/**
 * Groups by doc, sorted by doc id, each with its summary
 *
 * @method byDoc
 * @param {Array} rows
 * @returns {Array}
 */
export function byDoc(rows) {
	return group(rows, 'docId');
}

/**
 * Groups by day, oldest first, each with its summary
 *
 * @method byDay
 * @param {Array} rows
 * @returns {Array}
 */
export function byDay(rows) {
	return group(rows, 'day');
}
