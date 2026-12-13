import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { today } from 'prometheus/utils/calendar/range';

function defer() {
	let resolve;
	let reject;
	let promise = new Promise((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

module('Unit | Controller | app/project/calendar', function (hooks) {
	setupTest(hooks);

	hooks.beforeEach(function () {
		this.queries = [];
		this.handledErrors = [];
		this.respond = (modelName) => (modelName === 'issue' ? this.issues : this.milestones);
		this.issues = [{ id: '1', issueNumber: '7', subject: 'Login', status: 'done', startDate: '2026-11-30', endDate: '2026-12-02' }];
		this.milestones = [{ id: '3', name: 'Sprint 4', endDate: '2026-12-04' }];

		this.controller = this.owner.lookup('controller:app/project/calendar');
		let own = (name, value) => Object.defineProperty(this.controller, name, { value, configurable: true });
		let store = {
			query: (modelName, options) => {
				this.queries.push({ modelName, options });
				return Promise.resolve(this.respond(modelName, options));
			}
		};
		own('store', store);
		this.controller.shared.store = store;
		this.project = { id: '5', name: 'Prometheus', shortCode: 'APROM', workspaceId: null };
		own('trackedProject', { getProjectId: () => '5', getProject: () => this.project, shortCode: 'aprom' });
		own('errorManager', { handleLoadError: (error) => this.handledErrors.push(error) });
	});

	test('the view and date params give the range and its events', async function (assert) {
		this.controller.view = 'week';
		this.controller.date = '2026-12-02';
		await this.controller.load();

		assert.deepEqual(this.controller.range, { view: 'week', date: '2026-12-02', first: '2026-11-30', last: '2026-12-06' });
		assert.strictEqual(this.queries.length, 2, 'one issue and one milestone query');
		let issueQuery = this.queries.find((q) => q.modelName === 'issue').options;
		assert.true(issueQuery.query.includes('(Issue.projectId : 5)'), 'the tracked project id');
		assert.true(issueQuery.query.includes('(Issue.endDate >: 2026-11-30) AND (Issue.startDate <: 2026-12-06)'));
		assert.strictEqual(issueQuery.rels, 'assignedTo,issuemilestone');
		assert.deepEqual(
			this.controller.events.map((event) => [event.id, event.start, event.end, event.projectCode]),
			[
				['issue-1', '2026-11-30', '2026-12-02', 'aprom'],
				['milestone-3', '2026-12-04', '2026-12-04', 'aprom']
			]
		);
	});

	test('shared calendars: nothing is asked for unticked projects; a ticked one gets its own range query', async function (assert) {
		this.project.workspaceId = '3';
		this.controller.date = '2026-12-02';
		this.controller.shared.remember([{ id: '8', name: 'Gaia', shortCode: 'AGAIA' }]);
		await this.controller.load();
		assert.notOk(this.queries.some((q) => q.modelName === 'issue' && q.options.query.includes('(Issue.projectId : 8)')));

		this.controller.also = 'agaia,aprom';
		assert.deepEqual(this.controller.alsoCodes, ['AGAIA'], "this project's code is left out");
		await this.controller.load();
		await new Promise((resolve) => setTimeout(resolve, 0));
		let shared = this.queries.filter((q) => q.modelName === 'issue' && q.options.query.includes('(Issue.projectId : 8)'));
		assert.strictEqual(shared.length, 1);
		let event = this.controller.events.find((item) => item.shared);
		assert.strictEqual(event.projectCode, 'AGAIA');
		assert.true(event.readOnly);
	});

	test('shared calendars: a shared issue opens its issue page in its own project', function (assert) {
		let routes = [];
		Object.defineProperty(this.controller, 'router', { value: { transitionTo: (...args) => routes.push(args) }, configurable: true });
		this.controller.openEvent({ kind: 'issue', id: 'issue-9', number: 12, projectCode: 'AGAIA', shared: true, readOnly: true });
		assert.deepEqual(routes, [['app.project.issue.page', 'agaia', 12]]);
		assert.strictEqual(this.controller.editIssue, null, 'no edit sheet');
	});

	test('no params show the week of today', function (assert) {
		assert.strictEqual(this.controller.activeView, 'week');
		assert.strictEqual(this.controller.activeDate, today());
		this.controller.view = 'year';
		this.controller.date = 'not-a-date';
		assert.strictEqual(this.controller.activeView, 'week', 'an unknown view is the week');
		assert.strictEqual(this.controller.activeDate, today(), 'a bad date is today');
	});

	test('the agenda layouts list a month whatever the view param is', function (assert) {
		Object.defineProperty(this.controller, 'viewport', { value: { isPhone: true, isTablet: false }, configurable: true });
		assert.strictEqual(this.controller.activeView, 'month', 'no view param');
		this.controller.view = 'week';
		this.controller.date = '2026-12-02';
		assert.strictEqual(this.controller.range.first, '2026-11-30', 'the month grid range, not the week');
	});

	test('changing the view or the date re-queries', async function (assert) {
		this.controller.view = 'month';
		this.controller.date = '2026-11-15';
		await this.controller.load();
		assert.strictEqual(this.queries.length, 2);

		this.controller.setView('week');
		assert.strictEqual(this.controller.view, 'week');
		assert.strictEqual(this.queries.length, 4);
		assert.true(this.queries[2].options.query.includes('(Issue.endDate >: 2026-11-09)'), 'the week of the 15th');

		this.queries = [];
		this.controller.setDate('2026-12-20');
		assert.strictEqual(this.controller.date, '2026-12-20');
		assert.true(this.queries[0].options.query.includes('(Issue.endDate >: 2026-12-14)'), 'the week of the 20th');
	});

	test('a date in the same range does not re-query; a new search does', async function (assert) {
		this.controller.view = 'month';
		this.controller.date = '2026-11-15';
		await this.controller.load();
		this.controller.setDate('2026-11-20');
		assert.strictEqual(this.queries.length, 2, 'same month grid, no new request');

		this.controller.urlState.set({ query: '(Issue.status : done)' });
		assert.strictEqual(this.queries.length, 4);
		assert.true(this.queries[2].options.query.endsWith('AND ((Issue.status : done))'));
	});

	test('today clears the date param', function (assert) {
		this.controller.setDate('2026-11-15');
		this.controller.setDate(today());
		assert.strictEqual(this.controller.date, '');
	});

	test('the newest request wins', async function (assert) {
		let slow = defer();
		let first = true;
		this.respond = (modelName) => {
			if (modelName === 'issue' && first) {
				first = false;
				return slow.promise;
			}
			return modelName === 'issue' ? [{ id: '2', issueNumber: '8', subject: 'New', endDate: '2026-12-10' }] : [];
		};
		this.controller.date = '2026-11-15';
		let older = this.controller.load();
		this.controller.date = '2026-12-15';
		await this.controller.load();
		slow.resolve([{ id: '1', issueNumber: '7', subject: 'Old', endDate: '2026-11-15' }]);
		await older;

		assert.deepEqual(
			this.controller.events.map((event) => event.id),
			['issue-2']
		);
	});

	test('an error is kept for the error state, not thrown, and Try again reloads', async function (assert) {
		let error = new Error('down');
		this.respond = (modelName) => (modelName === 'issue' ? Promise.reject(error) : []);
		this.controller.date = '2026-11-15';
		await this.controller.load();

		assert.strictEqual(this.controller.loadError, error);
		assert.deepEqual(this.handledErrors, [error], 'the error manager sees it');
		assert.deepEqual(this.controller.events, []);

		this.respond = (modelName) => (modelName === 'issue' ? this.issues : []);
		await this.controller.retry();
		assert.strictEqual(this.controller.loadError, null);
		assert.strictEqual(this.controller.events.length, 1);
	});

	test('the same range loads again after an error', async function (assert) {
		this.respond = () => Promise.reject(new Error('down'));
		this.controller.date = '2026-11-15';
		await this.controller.load();
		this.respond = () => [];
		this.queries = [];
		await this.controller.load();
		assert.strictEqual(this.queries.length, 2);
		assert.strictEqual(this.controller.loadError, null);
	});

	module('moving a dragged issue', function (hooks) {
		hooks.beforeEach(async function () {
			this.toasts = [];
			let toasts = this.toasts;
			Object.defineProperty(this.controller, 'toasts', {
				value: {
					show(options) {
						let toast = { shown: [options.kind], update: (next) => toast.shown.push(next.kind) };
						toasts.push(toast);
						return toast;
					}
				},
				configurable: true
			});
			this.saved = defer();
			let saved = this.saved;
			this.issue = {
				id: '1',
				issueNumber: '7',
				subject: 'Login',
				startDate: '2026-11-30',
				endDate: '2026-12-02',
				rolledBack: false,
				setProperties(values) {
					Object.assign(this, values);
				},
				save: () => saved.promise,
				rollbackAttributes() {
					this.rolledBack = true;
					this.startDate = '2026-11-30';
					this.endDate = '2026-12-02';
				}
			};
			this.issues = [this.issue];
			this.controller.date = '2026-12-02';
			await this.controller.load();
		});

		test('both dates shift by the days, keeping the length, and the issue is saved with a toast', async function (assert) {
			let event = this.controller.events.find((e) => e.id === 'issue-1');
			let moving = this.controller.moveEvent(event, 3);

			assert.strictEqual(this.issue.startDate, '2026-12-03');
			assert.strictEqual(this.issue.endDate, '2026-12-05');
			assert.true(this.controller.events.find((e) => e.id === 'issue-1').saving, 'the event shows it is saving');

			this.saved.resolve();
			await moving;
			assert.deepEqual(this.toasts[0].shown, ['info', 'success']);
			assert.false(this.issue.rolledBack);
			assert.notOk(this.controller.events.find((e) => e.id === 'issue-1').saving);
		});

		test('a failed save restores the dates and shows an error toast', async function (assert) {
			let event = this.controller.events.find((e) => e.id === 'issue-1');
			let moving = this.controller.moveEvent(event, -2);
			this.saved.reject(new Error('422'));
			await moving;

			assert.true(this.issue.rolledBack);
			assert.strictEqual(this.issue.startDate, '2026-11-30');
			assert.strictEqual(this.issue.endDate, '2026-12-02');
			assert.deepEqual(this.toasts[0].shown, ['info', 'error']);
			assert.notOk(this.controller.events.find((e) => e.id === 'issue-1').saving);
		});

		test('milestones, read-only events and a zero shift save nothing', async function (assert) {
			let milestone = this.controller.events.find((e) => e.kind === 'milestone');
			let event = this.controller.events.find((e) => e.id === 'issue-1');
			await this.controller.moveEvent(milestone, 2);
			await this.controller.moveEvent({ ...event, readOnly: true }, 2);
			await this.controller.moveEvent(event, 0);

			assert.strictEqual(this.toasts.length, 0);
			assert.strictEqual(this.issue.startDate, '2026-11-30');
		});
	});
});
