/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The Gaia store queries of the calendar for a visible range. Every filter runs on the server; nothing lists
 * record ids.
 *
 * @module Utils.Calendar
 */

/**
 * The issues of a project that overlap the range: they end on or after its first day and start on or before
 * its last day, plus the issues with no start date whose end date is in the range. The active search, when
 * there is one, is ANDed in. Only hasOne relations are loaded.
 *
 * @function issueRangeQuery
 * @param {String} projectId
 * @param {Object} range `{ first, last }` as `YYYY-MM-DD`
 * @param {String} [search] the active search, in Gaia's query syntax
 * @returns {Object} the `store.query('issue', …)` options
 */
export function issueRangeQuery(projectId, { first, last }, search = '') {
	let overlapping = `((Issue.endDate >: ${first}) AND (Issue.startDate <: ${last}))`;
	let dueOnly = `((Issue.startDate NULL) AND (Issue.endDate >: ${first}) AND (Issue.endDate <: ${last}))`;
	let query = `((Issue.projectId : ${projectId}) AND (${overlapping} OR ${dueOnly}))`;
	let active = (search ?? '').trim();
	if (active && isBalanced(active)) {
		query = `(${query}) AND (${active})`;
	}
	return {
		query,
		rels: 'assignedTo,issuemilestone',
		sort: 'Issue.endDate',
		order: 'ASC',
		limit: -1
	};
}

/**
 * Whether the search's parentheses balance and never close a group they did not open, so ANDing it in cannot
 * escape the project and range scope. An unbalanced search is ignored.
 *
 * @function isBalanced
 * @param {String} search
 * @returns {Boolean}
 * @private
 */
function isBalanced(search) {
	let depth = 0;
	for (let char of search) {
		if (char === '(') {
			depth++;
		} else if (char === ')' && --depth < 0) {
			return false;
		}
	}
	return depth === 0;
}

/**
 * The milestones of a project whose end (due) date is in the range.
 *
 * @function milestoneRangeQuery
 * @param {String} projectId
 * @param {Object} range `{ first, last }` as `YYYY-MM-DD`
 * @returns {Object} the `store.query('milestone', …)` options
 */
export function milestoneRangeQuery(projectId, { first, last }) {
	return {
		query: `((Milestone.projectId : ${projectId}) AND (Milestone.endDate >: ${first}) AND (Milestone.endDate <: ${last}))`,
		sort: 'Milestone.endDate',
		order: 'ASC',
		limit: -1
	};
}

/**
 * The "blocks" links of a project's issues, for the planning of the Week and Day grid (as the Gantt loads its
 * links): links whose source or target issue is in the project, filtered by type on the server. No relations are
 * loaded; `blocksLinks` reads the issue ids from the link itself.
 *
 * @function blocksLinksQuery
 * @param {String} projectId
 * @returns {Object} the `store.query('issuelink', …)` options
 */
export function blocksLinksQuery(projectId) {
	return {
		query: `((Issuelink.type : blocks) AND ((Issuelink.projectId : ${projectId}) OR (Issuelink.targetProjectId : ${projectId})))`,
		limit: -1
	};
}

/**
 * The `{ sourceId, targetId }` pairs of loaded "blocks" links, as `plannedSchedule` takes them: the source issue
 * blocks the target issue. Links of other types or without both issue ids are left out.
 *
 * @function blocksLinks
 * @param {Array} links issuelink records
 * @returns {Array}
 */
export function blocksLinks(links = []) {
	return Array.from(links ?? [])
		.filter((link) => link?.type === 'blocks' && link.sourceIssueId && link.targetIssueId)
		.map((link) => ({ sourceId: String(link.sourceIssueId), targetId: String(link.targetIssueId) }));
}
