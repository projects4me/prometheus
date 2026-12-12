/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { dropChanges, readDropTarget } from 'prometheus/utils/board/drop-changes';

const issue = { status: 'new', statusId: '1', assignee: 'u1', typeId: 't1', priority: 'medium' };
const cell = (attributes) => {
	const element = document.createElement('div');
	Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
	return element;
};

module('Unit | Utility | board/drop-changes', function () {
	test('readDropTarget reads the cell status and row; without rows there is no row field', function (assert) {
		assert.deepEqual(
			readDropTarget(cell({ 'data-field-status': 'done', 'data-issue-status-id': '3', 'data-row-field': 'assignee', 'data-row-value': '' })),
			{ status: 'done', statusId: '3', rowField: 'assignee', rowValue: '' }
		);
		assert.deepEqual(readDropTarget(cell({ 'data-field-status': 'done', 'data-issue-status-id': '3' })), {
			status: 'done',
			statusId: '3',
			rowField: null,
			rowValue: ''
		});
	});

	test('status only: another column in the same row', function (assert) {
		assert.deepEqual(dropChanges(issue, { status: 'done', statusId: '3', rowField: 'assignee', rowValue: 'u1' }), { status: 'done', statusId: '3' });
		assert.deepEqual(dropChanges(issue, { status: 'done', statusId: '3', rowField: null, rowValue: '' }), { status: 'done', statusId: '3' }, 'and without rows');
	});

	test('row only: the same column in another row', function (assert) {
		assert.deepEqual(dropChanges(issue, { status: 'new', statusId: '1', rowField: 'assignee', rowValue: 'u2' }), { assignee: 'u2' });
		assert.deepEqual(dropChanges(issue, { status: 'new', statusId: '1', rowField: 'type', rowValue: 't2' }), { typeId: 't2' });
		assert.deepEqual(dropChanges(issue, { status: 'new', statusId: '1', rowField: 'priority', rowValue: 'high' }), { priority: 'high' });
	});

	test('both: another column in another row', function (assert) {
		assert.deepEqual(dropChanges(issue, { status: 'in_progress', statusId: '2', rowField: 'assignee', rowValue: 'u2' }), {
			status: 'in_progress',
			statusId: '2',
			assignee: 'u2'
		});
	});

	test('Unassigned clears the assignee, No type clears the type, a row without a priority keeps it', function (assert) {
		assert.deepEqual(dropChanges(issue, { status: 'new', rowField: 'assignee', rowValue: '' }), { assignee: null });
		assert.deepEqual(dropChanges(issue, { status: 'new', rowField: 'type', rowValue: '' }), { typeId: null });
		assert.deepEqual(dropChanges(issue, { status: 'new', rowField: 'priority', rowValue: '' }), {});
		assert.deepEqual(dropChanges({ ...issue, assignee: null }, { status: 'new', rowField: 'assignee', rowValue: '' }), {}, 'already unassigned');
	});

	test('the same cell changes nothing', function (assert) {
		assert.deepEqual(dropChanges(issue, { status: 'new', statusId: '1', rowField: 'type', rowValue: 't1' }), {});
	});
});
