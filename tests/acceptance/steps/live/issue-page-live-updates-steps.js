/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import steps from '../steps';
import { settled } from '@ember/test-helpers';
import { toArray } from 'prometheus/utils/array/to-array';
import { emitDomainEvent } from '../../../helpers/hermes-fake';

/**
 * #UNCOMMON steps for issue-page-live-updates.feature only.
 * Do not add these to tests/acceptance/steps/steps.js.
 *
 * @module tests/acceptance/steps/live/issue-page-live-updates-steps
 */
export default function (assert) {
	let toasts = [];
	// Each test boots a fresh app, so the spy on its toasts service goes with it
	QUnit.testDone(() => {
		toasts.length = 0;
	});

	function pageController(context) {
		return context.owner.lookup('controller:app.project.issue.page');
	}

	return steps(assert)
		.given('The issue $number has the conversation room $room', async function (number, room) {
			let issue = server.schema.issues.findBy({ issueNumber: parseInt(number, 10) });
			issue.update({ conversationRoomId: room });
			toasts.length = 0;
			let service = this.owner.lookup('service:toasts');
			let show = service.show;
			Object.defineProperty(service, 'show', {
				configurable: true,
				value: (options) => {
					toasts.push(options);
					return show(options);
				}
			});
			assert.ok(true, `Issue ${number} has the room ${room}`);
		})
		.when('The comment $id exists in the room $room', async function (id, room) {
			server.create('comment', { id, relatedId: room, relatedTo: 'conversationrooms', comment: 'A live comment' });
			assert.ok(true, `Comment ${id} exists in ${room}`);
		})
		.then('The open issue has the status $name', async function (name) {
			assert.equal(pageController(this).issue.status, name, 'Status follows the event');
		})
		.then('A toast says the status was changed', async function () {
			assert.ok(toasts.some((toast) => toast.kind === 'info'), 'An info toast was shown');
		})
		.then('The open issue is assigned to user $id', async function (id) {
			assert.equal(String(pageController(this).issue.get('assignedTo.id')), id, 'Assignee follows the event');
		})
		.then('The open issue lists the comment $id once', async function (id) {
			let comments = toArray(pageController(this).issue.comments).filter((comment) => comment.id === id);
			assert.equal(comments.length, 1, 'Comment is listed once');
		})
		.when('A workflow changes the subject of issue $number to "$subject"', async function (number, subject) {
			let issue = server.schema.issues.findBy({ issueNumber: parseInt(number, 10) });
			issue.update({ subject });
			assert.ok(true, `Issue ${number} is now "${subject}" in the API`);
		})
		.when('The workflow run $runId on issue $number finished with status $status', async function (runId, number, status) {
			let issue = server.schema.issues.findBy({ issueNumber: parseInt(number, 10) });
			server.create('workflowrun', { id: runId, workflowId: 'live-flow', status, entityType: 'Issue', entityId: issue.id, test: false });
			// Without the record in meta, the page reads the run by id
			emitDomainEvent(this.owner, {
				eventName: 'workflow.run.finished',
				projectId: '1',
				resourceType: 'workflowRun',
				resourceId: runId,
				actorId: null,
				meta: { workflowId: 'live-flow', status, test: false }
			});
			await settled();
			assert.ok(true, `Run ${runId} on issue ${number} finished`);
		})
		.when('Hermes reconnects', async function () {
			let socket = this.owner.lookup('service:hermes').socket;
			socket.connected = false;
			socket.simulateConnect();
			await settled();
			assert.ok(true, 'Hermes reconnected');
		})
		.then('The open issue has the subject "$subject"', async function (subject) {
			assert.equal(pageController(this).issue.subject, subject, 'The issue was read again');
		})
		.then('The open issue does not have the subject "$subject"', async function (subject) {
			assert.notEqual(pageController(this).issue.subject, subject, 'Another issue\'s run is ignored');
		})
		.then('A toast says the automation failed', async function () {
			let failed = toasts.filter((toast) => toast.kind === 'error');
			assert.equal(failed.length, 1, 'One failure toast');
			assert.ok(failed[0].actionLabel, 'It links to the workflow runs');
		})
		.then('$count toasts were shown', async function (count) {
			assert.equal(toasts.length, parseInt(count, 10), 'One toast per remote change');
		});
}
