import { module, test } from 'qunit';
import { calendarEvents, eventNumberText, issueEvent, issueEventText, milestoneEvent } from 'prometheus/utils/calendar/events';

function issue(attrs = {}) {
	return { id: '10', issueNumber: '42', subject: 'Fix the login', status: 'in_progress', startDate: '2026-11-02', endDate: '2026-11-04', ...attrs };
}

module('Unit | Utility | calendar/events', function () {
	test('a shared calendar issue is read-only, has no assignee and reads with its project code', function (assert) {
		let event = issueEvent(issue({ assignedTo: { id: 7, name: 'Rana' } }), {
			projectCode: 'agaia',
			projectName: 'Gaia',
			issuesEditable: true,
			shared: true
		});
		assert.true(event.shared);
		assert.true(event.readOnly);
		assert.strictEqual(event.assignee, null);
		assert.strictEqual(event.projectName, 'Gaia');
		assert.strictEqual(eventNumberText(event), 'AGAIA-42');
		assert.strictEqual(issueEventText(event), 'AGAIA-42 Fix the login');
	});

	test("this project's issues read with #number", function (assert) {
		let event = issueEvent(issue(), { projectCode: 'aprom', issuesEditable: true });
		assert.false(event.shared);
		assert.false(event.readOnly);
		assert.strictEqual(issueEventText(event), '#42 Fix the login');
		assert.strictEqual(eventNumberText({ number: null }), '');
	});

	test('an issue maps to an event with its dates, assignee and milestone', function (assert) {
		let event = issueEvent(issue({ assignedTo: { id: 7, name: 'Rana' }, issuemilestone: { id: 3, name: 'Sprint 4' } }), {
			projectCode: 'aprom'
		});
		assert.deepEqual(event, {
			id: 'issue-10',
			kind: 'issue',
			number: 42,
			subject: 'Fix the login',
			status: 'in_progress',
			start: '2026-11-02',
			end: '2026-11-04',
			assignee: { id: '7', name: 'Rana' },
			milestone: { id: '3', name: 'Sprint 4' },
			projectCode: 'aprom',
			projectName: null,
			shared: false,
			readOnly: true,
			record: issue({ assignedTo: { id: 7, name: 'Rana' }, issuemilestone: { id: 3, name: 'Sprint 4' } })
		});
	});

	test('relations of records are read without loading them', function (assert) {
		let record = issue({
			belongsTo(name) {
				return { value: () => (name === 'assignedTo' ? { id: '7', name: 'Rana' } : null) };
			}
		});
		let event = issueEvent(record);
		assert.deepEqual(event.assignee, { id: '7', name: 'Rana' });
		assert.strictEqual(event.milestone, null);
	});

	test('date-only and date-time values keep their calendar date in any time zone', function (assert) {
		let event = issueEvent(issue({ startDate: '2026-11-30 23:30:00', endDate: '2026-12-01T00:15:00+14:00' }));
		assert.strictEqual(event.start, '2026-11-30');
		assert.strictEqual(event.end, '2026-12-01');
	});

	test('an issue with only one date shows on that day; with none it has no event', function (assert) {
		let dueOnly = issueEvent(issue({ startDate: null, endDate: '2026-11-04' }));
		assert.strictEqual(dueOnly.start, '2026-11-04');
		assert.strictEqual(dueOnly.end, '2026-11-04');
		let startOnly = issueEvent(issue({ startDate: '2026-11-02', endDate: '' }));
		assert.strictEqual(startOnly.end, '2026-11-02');
		assert.strictEqual(issueEvent(issue({ startDate: null, endDate: null })), null);
		assert.strictEqual(issueEvent(issue({ startDate: 'soon', endDate: undefined })), null);
	});

	test('dates in the wrong order are put in order', function (assert) {
		let event = issueEvent(issue({ startDate: '2026-11-09', endDate: '2026-11-04' }));
		assert.strictEqual(event.start, '2026-11-04');
		assert.strictEqual(event.end, '2026-11-09');
	});

	test('issues may be marked editable', function (assert) {
		assert.false(issueEvent(issue(), { issuesEditable: true }).readOnly);
	});

	test('a milestone shows on its due date and is read-only', function (assert) {
		let event = milestoneEvent(
			{ id: 3, name: 'Sprint 4', status: 'planned', startDate: '2026-11-01', endDate: '2026-11-20 00:00:00' },
			{ projectCode: 'aprom' }
		);
		assert.deepEqual(event, {
			id: 'milestone-3',
			kind: 'milestone',
			number: null,
			subject: 'Sprint 4',
			status: 'planned',
			start: '2026-11-20',
			end: '2026-11-20',
			assignee: null,
			milestone: { id: '3', name: 'Sprint 4' },
			projectCode: 'aprom',
			projectName: null,
			shared: false,
			readOnly: true
		});
		assert.strictEqual(milestoneEvent({ id: 4, name: 'Later', endDate: null }), null);
	});

	test('events come in date order, milestones first on the same days', function (assert) {
		let events = calendarEvents({
			issues: [
				issue({ id: '1', issueNumber: '9', startDate: '2026-11-20', endDate: '2026-11-20' }),
				issue({ id: '2', issueNumber: '5', startDate: '2026-11-20', endDate: '2026-11-20' }),
				issue({ id: '3', startDate: '2026-11-02', endDate: '2026-11-25' }),
				issue({ id: '4', startDate: null, endDate: null })
			],
			milestones: [{ id: 3, name: 'Sprint 4', endDate: '2026-11-20' }]
		});
		assert.deepEqual(
			events.map((event) => event.id),
			['issue-3', 'milestone-3', 'issue-2', 'issue-1']
		);
	});

	test('no data gives no events', function (assert) {
		assert.deepEqual(calendarEvents(), []);
		assert.deepEqual(calendarEvents({ issues: null, milestones: undefined }), []);
	});

	test('an issue event keeps its record for the issue tooltip, a milestone has none', function (assert) {
		let record = issue({ priority: 'high' });
		assert.strictEqual(issueEvent(record, { projectCode: 'aprom' }).record, record);
		assert.strictEqual(milestoneEvent({ id: 1, name: 'M', endDate: '2026-11-04' }, { projectCode: 'aprom' })?.record, undefined);
	});
});
