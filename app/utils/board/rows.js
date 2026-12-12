/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The rows (swimlanes) of a task board milestone: its issues grouped by assignee, issue type or priority. Pure
 * functions, one per field; the board renders one row per entry, each with one cell per status.
 *
 * A row is `{ key, field, value, label, labelKey, user, type, count, issues }`:
 * - `value` is the field's value the row stands for (user id, type id or priority), `null` for Unassigned / No type;
 * - `label` is a display name (user or type name), `labelKey` a translation key when the label is translated;
 * - `user` (assignee rows) and `type` (type rows) are the records, for the avatar and the type label;
 * - `issues` keeps the order of the issues given.
 *
 * @class Rows
 * @namespace Prometheus.Utils.Board
 */

/**
 * The fields the board can group rows by
 *
 * @property ROW_FIELDS
 * @type Array<String>
 * @final
 */
export const ROW_FIELDS = ['none', 'assignee', 'type', 'priority'];

/**
 * The priorities, highest first
 *
 * @property PRIORITY_ORDER
 * @type Array<String>
 * @final
 */
export const PRIORITY_ORDER = ['blocker', 'critical', 'high', 'medium', 'low'];

function row(field, value, extra, issues) {
	return {
		key: `${field}:${value ?? ''}`,
		field,
		value,
		label: null,
		labelKey: null,
		user: null,
		type: null,
		...extra,
		count: issues.length,
		issues
	};
}

function groupBy(issues, valueOf) {
	const groups = new Map();
	issues.forEach((issue) => {
		const value = valueOf(issue) || null;
		if (!groups.has(value)) {
			groups.set(value, []);
		}
		groups.get(value).push(issue);
	});
	return groups;
}

// A related record can be a proxy (an async belongsTo), whose fields are read through its own getter
function read(record, key) {
	if (!record) return undefined;
	return typeof record.get === 'function' ? record.get(key) : record[key];
}

function nameOf(record) {
	return String(read(record, 'name') ?? '');
}

/**
 * One row without a header holding every issue
 *
 * @method noneRows
 * @param {Array} issues
 * @return {Array<Object>}
 * @public
 */
export function noneRows(issues = []) {
	return [row('none', null, {}, issues.slice())];
}

/**
 * One row per user with issues, by name, then Unassigned (always shown)
 *
 * @method assigneeRows
 * @param {Array} issues
 * @param {Array} members The project's members (user records), to find each assignee
 * @return {Array<Object>}
 * @public
 */
export function assigneeRows(issues = [], members = []) {
	const groups = groupBy(issues, (issue) => issue.assignee);
	const unassigned = groups.get(null) ?? [];
	groups.delete(null);

	const rows = Array.from(groups, ([id, rowIssues]) => {
		const user = members.find((member) => String(read(member, 'id')) === String(id)) ?? rowIssues[0].assignedTo ?? null;
		return row('assignee', id, { label: nameOf(user) || String(id), user }, rowIssues);
	});
	rows.sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '', undefined, { sensitivity: 'base' }));
	rows.push(row('assignee', null, { labelKey: 'views.app.board.rows.unassigned' }, unassigned));
	return rows;
}

/**
 * One row per issue type with issues, in the project's type order, then No type
 *
 * @method typeRows
 * @param {Array} issues
 * @param {Array} issueTypes The project's issue types, in order
 * @return {Array<Object>}
 * @public
 */
export function typeRows(issues = [], issueTypes = []) {
	const groups = groupBy(issues, (issue) => issue.typeId);
	const rows = [];
	issueTypes.forEach((type) => {
		const id = read(type, 'id');
		const rowIssues = groups.get(id);
		if (rowIssues) {
			rows.push(row('type', id, { label: nameOf(type), type }, rowIssues));
			groups.delete(id);
		}
	});
	// Types the project no longer lists keep their cards, after the listed ones
	groups.forEach((rowIssues, id) => {
		if (id !== null) {
			const type = rowIssues[0].issuetype ?? null;
			rows.push(row('type', id, { label: nameOf(type) || String(id), type }, rowIssues));
		}
	});
	if (groups.has(null)) {
		rows.push(row('type', null, { labelKey: 'views.app.board.rows.noType' }, groups.get(null)));
	}
	return rows;
}

/**
 * One row per priority with issues, highest first
 *
 * @method priorityRows
 * @param {Array} issues
 * @return {Array<Object>}
 * @public
 */
export function priorityRows(issues = []) {
	const groups = groupBy(issues, (issue) => issue.priority);
	const known = PRIORITY_ORDER.filter((priority) => groups.has(priority)).map((priority) =>
		row('priority', priority, { labelKey: `views.app.issue.lists.priority.${priority}` }, groups.get(priority))
	);
	// A priority outside the list keeps its cards in a row of its own, after the known ones
	const other = Array.from(groups)
		.filter(([priority]) => !PRIORITY_ORDER.includes(priority))
		.map(([priority, rowIssues]) => row('priority', priority, { label: priority ?? '-' }, rowIssues));
	return [...known, ...other];
}

/**
 * The rows of a milestone's issues grouped by the field; an unknown field groups nothing (`none`)
 *
 * @method buildRows
 * @param {String} field none, assignee, type or priority
 * @param {Array} issues
 * @param {Object} lookups `{ members, issueTypes }`
 * @return {Array<Object>}
 * @public
 */
export function buildRows(field, issues = [], { members = [], issueTypes = [] } = {}) {
	switch (field) {
		case 'assignee':
			return assigneeRows(issues, toArray(members));
		case 'type':
			return typeRows(issues, toArray(issueTypes));
		case 'priority':
			return priorityRows(issues);
		default:
			return noneRows(issues);
	}
}

/**
 * The fields a new issue added from a row's cell starts with: the row's assignee (none for Unassigned), type (none
 * for No type) or priority. Nothing for no row, or a row without a priority.
 *
 * @method rowDefaults
 * @param {Object} row A row from buildRows
 * @return {Object}
 * @public
 */
export function rowDefaults(row) {
	switch (row?.field) {
		case 'assignee':
			return { assignee: row.value ?? null, assignedTo: row.value ? row.user : null };
		case 'type':
			return { typeId: row.value ?? null };
		case 'priority':
			return row.value ? { priority: row.value } : {};
		default:
			return {};
	}
}

function toArray(list) {
	if (!list) return [];
	if (Array.isArray(list)) return list;
	return typeof list.toArray === 'function' ? list.toArray() : Array.from(list);
}
