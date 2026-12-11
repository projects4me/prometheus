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
 * The issue list's `query` for the issues that cover one day: they start on or before it and end on or after it,
 * plus the issues with no start date that are due on it. Same operators as `issueRangeQuery`. The list adds the
 * project itself. The active search, when there is one, is ANDed in.
 *
 * @function dayIssuesQuery
 * @param {String} date `YYYY-MM-DD`
 * @param {String} [search] the active search, in Gaia's query syntax
 * @returns {String}
 */
export function dayIssuesQuery(date, search = '') {
	let covering = `((Issue.startDate <: ${date}) AND (Issue.endDate >: ${date}))`;
	let dueOnly = `((Issue.startDate NULL) AND (Issue.endDate >: ${date}) AND (Issue.endDate <: ${date}))`;
	let query = `(${covering} OR ${dueOnly})`;
	let active = (search ?? '').trim();
	if (active && isBalanced(active)) {
		query = `(${query}) AND (${active})`;
	}
	return query;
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
 * A value put into a workspace project query as is: an id or a project code. Anything else would change the
 * query, so it throws.
 *
 * @function queryToken
 * @param {String|Number} value
 * @returns {String}
 * @private
 */
function queryToken(value) {
	let token = String(value ?? '');
	if (!/^[A-Za-z0-9_-]+$/.test(token)) {
		throw new Error(`Not a valid id or project code: ${token}`);
	}
	return token;
}

/**
 * One page of the other projects of a workspace, by name, for the shared calendars list. Gaia returns only the
 * projects the user may read.
 *
 * @function workspaceProjectsQuery
 * @param {String} workspaceId
 * @param {String} projectId this project, left out
 * @param {Number} [page=1]
 * @returns {Object} the `store.query('project', …)` options, without the limit
 */
export function workspaceProjectsQuery(workspaceId, projectId, page = 1) {
	return {
		query: `((Project.workspaceId : ${queryToken(workspaceId)}) AND (Project.id !: ${queryToken(projectId)}))`,
		fields: 'Project.id,Project.name,Project.shortCode,Project.workspaceId',
		sort: 'Project.name',
		order: 'asc',
		page: Math.max(1, Number(page) || 1)
	};
}

/**
 * The project of the workspace with a code, for a ticked shared calendar that is not on the loaded page of the
 * list. The ids and the code may only hold letters, digits, `_` and `-`; anything else throws.
 *
 * @function workspaceProjectByCodeQuery
 * @param {String} workspaceId
 * @param {String} code
 * @returns {Object} the `store.query('project', …)` options
 */
export function workspaceProjectByCodeQuery(workspaceId, code) {
	return {
		query: `((Project.workspaceId : ${queryToken(workspaceId)}) AND (Project.shortCode : ${queryToken(code)}))`,
		fields: 'Project.id,Project.name,Project.shortCode,Project.workspaceId',
		limit: 1
	};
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
