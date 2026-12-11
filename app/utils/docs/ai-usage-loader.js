/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { hasNextPage } from 'prometheus/utils/quick-list/page-window';

export const PAGE_SIZE = 500;
// safety cap on the paging loop (200 pages of 500 rows)
export const MAX_PAGES = 200;

const FIELDS = [
	'projectId', 'docId', 'day', 'runKind', 'runs', 'rejectedRuns', 'inputTokens', 'outputTokens', 'costUsd',
	'accepted', 'edited', 'rejected', 'expired', 'optOuts', 'optedOutNow'
];

/**
 * The Gaia query of the totals. Gaia's `>:` and `<:` are inclusive (>= and <=), so `from` and `to` are both
 * days of the range.
 *
 * @method totalsQuery
 * @param {Object} options projectId, docId (optional), from and to (YYYY-MM-DD)
 * @returns {String}
 */
export function totalsQuery({ projectId, docId, from, to }) {
	let parts = [`(Docassisttotal.projectId : ${projectId})`];
	if (docId) {
		parts.push(`(Docassisttotal.docId : ${docId})`);
	}
	parts.push(`(Docassisttotal.day >: ${from})`, `(Docassisttotal.day <: ${to})`);
	return `(${parts.join(' AND ')})`;
}

/**
 * Reads every docassisttotal row of the range, page after page, as plain objects
 *
 * @method loadTotals
 * @param {Store} store
 * @param {Object} options projectId, docId (optional), from and to (YYYY-MM-DD)
 * @returns {Promise<Array>}
 */
export async function loadTotals(store, options) {
	let query = totalsQuery(options);
	let rows = [];
	for (let page = 1; page <= MAX_PAGES; page++) {
		let result = await store.query('docassisttotal', { query, rels: 'none', limit: PAGE_SIZE, page });
		let records = result.slice ? result.slice() : Array.from(result);
		for (let record of records) {
			rows.push(Object.fromEntries(FIELDS.map((field) => [field, record[field]])));
		}
		// an empty page ends the loop even if `next` is still advertised, so it can never spin
		if (records.length === 0 || !hasNextPage(result.meta)) {
			break;
		}
	}
	return rows;
}
