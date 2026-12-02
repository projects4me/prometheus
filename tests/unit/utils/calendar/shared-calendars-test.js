import { module, test } from 'qunit';
import SharedCalendars from 'prometheus/utils/calendar/shared-calendars';

const RANGE = { workspaceId: '3', first: '2026-11-30', last: '2027-01-10', search: '' };

/** A store that answers project lookups and issue queries, and records every query. */
function fakeStore({ projects = [], issues = {}, failFor = [] } = {}) {
	let queries = [];
	return {
		queries,
		async query(model, options) {
			queries.push({ model, query: options.query });
			if (model === 'project') {
				let code = (options.query.match(/Project\.shortCode : ([^)]+)\)/) || [])[1];
				return projects.filter((project) => project.shortCode === code);
			}
			let projectId = (options.query.match(/Issue\.projectId : ([^)]+)\)/) || [])[1];
			if (failFor.includes(projectId)) {
				throw new Error('Access denied');
			}
			return issues[projectId] ?? [];
		}
	};
}

const ISSUE = { id: '91', issueNumber: '7', subject: 'Ship it', status: 'todo', startDate: '2026-12-02', endDate: '2026-12-03' };

module('Unit | Utility | calendar/shared-calendars', function () {
	test('nothing is requested until a project is ticked', async function (assert) {
		let store = fakeStore();
		let shared = new SharedCalendars({ store });
		shared.remember([{ id: '8', name: 'Gaia', shortCode: 'AGAIA' }]);
		shared.sync([], RANGE);
		assert.deepEqual(store.queries, []);
		assert.deepEqual(shared.events, []);
	});

	test('a ticked project gets one range query and its events are shared and read-only', async function (assert) {
		let store = fakeStore({ issues: { 8: [ISSUE] } });
		let shared = new SharedCalendars({ store });
		shared.remember([{ id: '8', name: 'Gaia', shortCode: 'agaia' }]);
		shared.sync(['AGAIA'], { ...RANGE, search: '(Issue.status : todo)' });
		await new Promise((resolve) => setTimeout(resolve, 0));
		assert.strictEqual(store.queries.length, 1, 'one range query, no lookup for a listed project');
		assert.ok(store.queries[0].query.includes('(Issue.projectId : 8)'));
		assert.ok(store.queries[0].query.includes('(Issue.status : todo)'), 'the search is ANDed in');
		let [event] = shared.events;
		assert.strictEqual(event.projectCode, 'AGAIA');
		assert.true(event.shared);
		assert.true(event.readOnly);
	});

	test('the same range is not loaded again; unticking drops the events', async function (assert) {
		let store = fakeStore({ issues: { 8: [ISSUE] } });
		let shared = new SharedCalendars({ store });
		shared.remember([{ id: '8', name: 'Gaia', shortCode: 'AGAIA' }]);
		shared.sync(['AGAIA'], RANGE);
		await new Promise((resolve) => setTimeout(resolve, 0));
		shared.sync(['AGAIA'], RANGE);
		assert.strictEqual(store.queries.length, 1);
		assert.strictEqual(shared.events.length, 1);
		shared.sync([], RANGE);
		assert.deepEqual(shared.events, []);
		assert.deepEqual(shared.codes, []);
	});

	test('a project not on the list is looked up by code in the workspace', async function (assert) {
		let store = fakeStore({ projects: [{ id: '9', name: 'Hermes', shortCode: 'AH' }], issues: { 9: [ISSUE] } });
		let shared = new SharedCalendars({ store });
		shared.sync(['AH'], RANGE);
		await new Promise((resolve) => setTimeout(resolve, 0));
		assert.ok(store.queries[0].query.includes('(Project.workspaceId : 3) AND (Project.shortCode : AH)'));
		assert.strictEqual(shared.events.length, 1);
		assert.strictEqual(shared.projectOf('ah').name, 'Hermes');
	});

	test('a project the user cannot read fails on its own', async function (assert) {
		let errors = [];
		let store = fakeStore({ issues: { 8: [ISSUE] }, failFor: ['9'] });
		let shared = new SharedCalendars({ store, onError: (error) => errors.push(error) });
		shared.remember([
			{ id: '8', name: 'Gaia', shortCode: 'AGAIA' },
			{ id: '9', name: 'Hermes', shortCode: 'AH' }
		]);
		shared.sync(['AGAIA', 'AH', 'NOPE'], RANGE);
		await new Promise((resolve) => setTimeout(resolve, 0));
		assert.deepEqual(shared.failedCodes, ['AH', 'NOPE']);
		assert.strictEqual(shared.events.length, 1, 'the readable project still shows');
		assert.strictEqual(errors.length, 2);
	});
});
