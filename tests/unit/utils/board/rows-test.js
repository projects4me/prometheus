/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { buildRows, assigneeRows, typeRows, priorityRows, noneRows, rowDefaults } from 'prometheus/utils/board/rows';

const issue = (id, fields = {}) => ({ id, status: 'new', priority: 'medium', assignee: null, typeId: null, ...fields });

module('Unit | Utility | board/rows', function () {
	test('none is one row holding every issue, in order', function (assert) {
		const issues = [issue(2), issue(1)];
		const rows = noneRows(issues);

		assert.strictEqual(rows.length, 1);
		assert.deepEqual(rows[0].issues.map((i) => i.id), [2, 1]);
		assert.strictEqual(rows[0].count, 2);
		assert.strictEqual(rows[0].field, 'none');
		assert.deepEqual(buildRows('none', issues), rows, 'buildRows none is noneRows');
		assert.deepEqual(buildRows('milestone', issues), rows, 'an unknown field groups nothing');
		assert.deepEqual(buildRows(undefined, issues), rows, 'no field groups nothing');
	});

	test('assignee rows: users with issues by name, Unassigned last', function (assert) {
		const members = [
			{ id: '1', name: 'zoe' },
			{ id: '2', name: 'Adam' },
			{ id: '3', name: 'Mia' }
		];
		const outsider = { id: '9', name: 'Ben' };
		const issues = [
			issue(1, { assignee: '1' }),
			issue(2, { assignee: '2' }),
			issue(3, { assignee: '1' }),
			issue(4, { assignee: '9', assignedTo: outsider })
		];

		const rows = assigneeRows(issues, members);

		assert.deepEqual(rows.map((r) => r.label), ['Adam', 'Ben', 'zoe', null], 'alphabetical, case-insensitive; members without issues are left out');
		assert.deepEqual(rows.map((r) => r.value), ['2', '9', '1', null]);
		assert.deepEqual(rows.map((r) => r.count), [1, 1, 2, 0]);
		assert.strictEqual(rows[0].user, members[1], 'the member record is the row user');
		assert.strictEqual(rows[1].user, outsider, 'a user outside the members comes from the issue');
		assert.strictEqual(rows[3].labelKey, 'views.app.board.rows.unassigned', 'Unassigned is shown even without issues');
		assert.deepEqual(rows[2].issues.map((i) => i.id), [1, 3], 'issues keep their order');
		assert.strictEqual(rows[2].key, 'assignee:1');
		assert.strictEqual(rows[3].key, 'assignee:');
	});

	test('assignee rows: unassigned issues go to the Unassigned row', function (assert) {
		const rows = buildRows('assignee', [issue(1), issue(2, { assignee: '' })], { members: [] });

		assert.strictEqual(rows.length, 1);
		assert.strictEqual(rows[0].count, 2);
		assert.strictEqual(rows[0].value, null);
	});

	test('type rows: the project type order, then No type; types without issues are left out', function (assert) {
		const types = [
			{ id: 't1', name: 'Story' },
			{ id: 't2', name: 'Bug' },
			{ id: 't3', name: 'Task' }
		];
		const issues = [issue(1, { typeId: 't3' }), issue(2), issue(3, { typeId: 't1' }), issue(4, { typeId: 't3' })];

		const rows = typeRows(issues, types);

		assert.deepEqual(rows.map((r) => r.value), ['t1', 't3', null]);
		assert.deepEqual(rows.map((r) => r.count), [1, 2, 1]);
		assert.strictEqual(rows[1].type, types[2]);
		assert.strictEqual(rows[1].label, 'Task');
		assert.strictEqual(rows[2].labelKey, 'views.app.board.rows.noType');
		assert.deepEqual(buildRows('type', issues, { issueTypes: types }), rows);
	});

	test('type rows: no No type row when every issue has a type, and unlisted types keep their cards', function (assert) {
		const rows = typeRows([issue(1, { typeId: 't9', issuetype: { name: 'Epic' } })], [{ id: 't1', name: 'Story' }]);

		assert.deepEqual(rows.map((r) => r.label), ['Epic']);
	});

	test('priority rows: blocker, critical, high, medium, low; only those with issues', function (assert) {
		const issues = [
			issue(1, { priority: 'low' }),
			issue(2, { priority: 'blocker' }),
			issue(3, { priority: 'medium' }),
			issue(4, { priority: 'low' }),
			issue(5, { priority: 'high' })
		];

		const rows = priorityRows(issues);

		assert.deepEqual(rows.map((r) => r.value), ['blocker', 'high', 'medium', 'low']);
		assert.deepEqual(rows.map((r) => r.count), [1, 1, 1, 2]);
		assert.strictEqual(rows[0].labelKey, 'views.app.issue.lists.priority.blocker');
		assert.deepEqual(buildRows('priority', issues), rows);
	});

	test('priority rows: an unknown priority keeps its cards after the known ones', function (assert) {
		const rows = priorityRows([issue(1, { priority: 'urgent' }), issue(2, { priority: 'critical' })]);

		assert.deepEqual(rows.map((r) => r.value), ['critical', 'urgent']);
		assert.strictEqual(rows[1].label, 'urgent');
	});

	test('rowDefaults presets the row value for a new issue', function (assert) {
		const user = { id: 'u1' };
		assert.deepEqual(rowDefaults({ field: 'assignee', value: 'u1', user }), { assignee: 'u1', assignedTo: user });
		assert.deepEqual(rowDefaults({ field: 'assignee', value: null }), { assignee: null, assignedTo: null }, 'Unassigned clears the assignee');
		assert.deepEqual(rowDefaults({ field: 'type', value: 't1' }), { typeId: 't1' });
		assert.deepEqual(rowDefaults({ field: 'type', value: null }), { typeId: null });
		assert.deepEqual(rowDefaults({ field: 'priority', value: 'high' }), { priority: 'high' });
		assert.deepEqual(rowDefaults({ field: 'priority', value: null }), {});
		assert.deepEqual(rowDefaults({ field: 'none', value: null }), {});
		assert.deepEqual(rowDefaults(undefined), {});
	});
});
