/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * What a card dropped on a task board cell changes: the cell's status and, when the board shows rows, the row's
 * field (assignee, type or priority). Pure functions; the board controller applies and saves the changes.
 *
 * @class DropChanges
 * @namespace Prometheus.Utils.Board
 */

/**
 * The issue attribute each row field sets
 *
 * @property ROW_ATTRIBUTES
 * @type Object
 * @final
 */
export const ROW_ATTRIBUTES = { assignee: 'assignee', type: 'typeId', priority: 'priority' };

/**
 * The status and row of a board cell (`.task-board__cards`), from its data attributes
 *
 * @method readDropTarget
 * @param {HTMLElement} element The cell
 * @return {Object} `{ status, statusId, rowField, rowValue }`; rowField is null without rows, rowValue '' for
 *   Unassigned / No type
 * @public
 */
export function readDropTarget(element) {
	return {
		status: element?.getAttribute('data-field-status') || null,
		statusId: element?.getAttribute('data-issue-status-id') || null,
		rowField: element?.getAttribute('data-row-field') || null,
		rowValue: element?.getAttribute('data-row-value') ?? ''
	};
}

/**
 * The fields a drop on the target changes on the issue: `status` and `statusId` when the column differs, and the
 * row's attribute (`assignee`, `typeId` or `priority`) when the row differs. Unassigned and No type clear the value
 * (null); a row without a priority leaves the priority alone.
 *
 * @method dropChanges
 * @param {Object} issue
 * @param {Object} target From readDropTarget
 * @return {Object} Only the changed fields; empty when the drop changes nothing
 * @public
 */
export function dropChanges(issue, target) {
	const changes = {};
	if (target.status && target.status !== issue.status) {
		changes.status = target.status;
		changes.statusId = target.statusId;
	}
	const attribute = ROW_ATTRIBUTES[target.rowField];
	if (attribute) {
		const value = target.rowValue || null;
		const unchanged = String(issue[attribute] ?? '') === String(value ?? '');
		if (!unchanged && !(attribute === 'priority' && value === null)) {
			changes[attribute] = value;
		}
	}
	return changes;
}
