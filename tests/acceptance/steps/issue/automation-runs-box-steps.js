/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import steps from '../steps';
import { click, settled } from '@ember/test-helpers';
import { Response } from 'miragejs';
import { emitDomainEvent } from '../../../helpers/hermes-fake';

const BOX = '[data-test-automation-runs]';

/**
 * #UNCOMMON steps for automation-runs-box.feature only.
 * Do not add these to tests/acceptance/steps/steps.js.
 *
 * @module tests/acceptance/steps/issue/automation-runs-box-steps
 */
export default function (assert) {
	function issueId(number) {
		return server.schema.issues.findBy({ issueNumber: parseInt(number, 10) }).id;
	}

	function runDates() {
		return Array.from(document.querySelectorAll(`${BOX} [data-test-automation-run]`)).map((row) => row.getAttribute('data-test-automation-run'));
	}

	return steps(assert)
		.given('The workflow $name has $count runs on issue $number and $other run on issue $otherNumber', async function (name, count, number, other, otherNumber) {
			server.create('workflow', { id: 'triage', name });
			for (let index = 1; index <= parseInt(count, 10); index++) {
				server.create('workflowrun', {
					id: `run-${index}`, workflowId: 'triage', status: 'completed', test: false, entityType: 'Issue', entityId: issueId(number),
					startedAt: `2026-12-0${index} 10:00:00`, finishedAt: `2026-12-0${index} 10:02:00`
				});
			}
			server.create('workflowrun', {
				id: 'run-other', workflowId: 'triage', status: 'completed', test: false, entityType: 'Issue', entityId: issueId(otherNumber),
				startedAt: '2026-12-09 10:00:00', finishedAt: '2026-12-09 10:02:00'
			});
			assert.ok(true, 'Runs created');
		})
		.given('The runs request fails', async function () {
			server.get('/workflowrun', () => new Response(500, {}, { errors: [{ detail: 'boom' }] }));
			assert.ok(true, 'The runs request fails');
		})
		.when('The runs request works again', async function () {
			server.get('/workflowrun', (schema) => schema.workflowruns.all());
			assert.ok(true, 'The runs request works');
		})
		.when('The workflow run $runId on issue $number finished with status $status', async function (runId, number, status) {
			server.create('workflow', { id: 'live-flow', name: 'Live flow' });
			server.create('workflowrun', {
				id: runId, workflowId: 'live-flow', status, entityType: 'Issue', entityId: issueId(number), test: false,
				startedAt: '2026-12-10 10:00:00', finishedAt: '2026-12-10 10:01:00'
			});
			emitDomainEvent(this.owner, {
				eventName: 'workflow.run.finished',
				projectId: '1',
				resourceType: 'workflowRun',
				resourceId: runId,
				actorId: null,
				meta: { workflowId: 'live-flow', status, test: false, entityType: 'Issue', entityId: issueId(number) }
			});
			await settled();
			assert.ok(true, `Run ${runId} finished`);
		})
		.when('User clicks Show more in the Automation runs box', async function () {
			await click('[data-test-automation-runs-more]');
			assert.ok(true, 'Show more clicked');
		})
		.when('User clicks Try again in the Automation runs box', async function () {
			await click(`${BOX} [data-test-error-state-retry]`);
			assert.ok(true, 'Try again clicked');
		})
		.then('The Automation runs box lists $count runs, the newest first', async function (count) {
			let ids = runDates();
			assert.equal(ids.length, parseInt(count, 10), `${count} runs are listed`);
			let numbers = ids.map((id) => parseInt(id.replace('run-', ''), 10)).filter((n) => !Number.isNaN(n));
			assert.deepEqual(numbers, [...numbers].sort((a, b) => b - a), 'Newest first');
			assert.notOk(ids.includes('run-other'), 'The run of another issue is not listed');
		})
		.then('The Automation runs box shows the workflow $name with a status tag', async function (name) {
			assert.dom(`${BOX} [data-test-automation-run-workflow]`).hasText(name);
			assert.dom(`${BOX} [data-test-automation-run-status]`).exists();
		})
		.then('The Automation runs box has no Show more', async function () {
			assert.dom('[data-test-automation-runs-more]').doesNotExist();
		})
		.then('The Automation runs box is empty', async function () {
			assert.dom(`${BOX} [data-test-automation-runs-empty]`).exists();
		})
		.then('The Automation runs box shows an error', async function () {
			assert.dom(`${BOX} [data-test-automation-runs-error]`).exists();
		})
		.then('The open issue page shows its subject', async function () {
			assert.dom('.issue-subject').exists();
		});
}
