import steps from '../steps';
import { settled, getContext, visit } from '@ember/test-helpers';
import { Response } from 'miragejs';
import Sortable from 'sortablejs';
import Context from '../../../../mirage/yadda-context/context';

const userId = (name) => name.replace('User_', '');

function cellSelector(status, user) {
	return `.task-board__pane--open [data-row-field="assignee"][data-row-value="${userId(user)}"][data-field-status="${status}"]`;
}

export default function (assert) {
	let patches = [];
	let issueId = null;

	return steps(assert)
		.given('The new issue is assigned to User_1 and the other issues to User_2', function () {
			let issues = server.schema.milestones.find(1).issues.models;
			issueId = issues.find((issue) => issue.status === 'new').id;
			issues.forEach((issue) => issue.update({ assignee: issue.id === issueId ? '1' : '2' }));
			// The board's issue callback answers the GETs; a PATCH is passed the issue only and returns it.
			let context = new Context();
			let boardCallback = context.get('customCallback');
			context.set('customCallback', function (issues, request) {
				return request ? boardCallback(issues, request) : issues;
			});
			patches = [];
			server.pretender.handledRequest = (verb, path, request) => {
				if (verb === 'PATCH' && path.includes('/issue/')) {
					patches.push(JSON.parse(request.requestBody).data.attributes);
				}
			};
		})
		.given('The board shows rows by assignee', function () {
			getContext().owner.lookup('controller:app/project/board').rowsBy = 'assignee';
		})
		.given('Saving an issue fails', function () {
			server.patch('/issue/:id', () => new Response(500, {}, { errors: [{ status: '500', title: 'Server error' }] }));
		})
		.when('User drags the new issue from the $from row to the $status cell of the $to row', async function (from, status, to) {
			let item = document.querySelector(`${cellSelector('new', from)} [data-field-issue-id="${issueId}"]`);
			let fromCell = item.parentElement;
			let toCell = document.querySelector(cellSelector(status, to));
			let oldIndex = [...fromCell.children].indexOf(item);
			// Moves the card and reports the drop the way SortableJS does.
			toCell.appendChild(item);
			Sortable.get(fromCell).option('onEnd')({ item, from: fromCell, to: toCell, oldIndex });
			await settled();
		})
		.when('User reloads the board', async function () {
			await visit('/app');
			await visit('/app/project/project_1/board');
		})
		.then('One request saved the new issue with assignee $user and status $status', function (user, status) {
			assert.strictEqual(patches.length, 1, 'one PATCH');
			assert.strictEqual(patches[0].assignee, userId(user));
			assert.strictEqual(patches[0].status, status);
			assert.strictEqual(server.schema.issues.find(issueId).assignee, userId(user), 'the server has the new assignee');
		})
		.then('The new issue is in the $status cell of the $user row', function (status, user) {
			assert.dom(`${cellSelector(status, user)} [data-field-issue-id="${issueId}"]`).exists({ count: 1 });
			assert.dom(`.task-board__pane--open [data-field-issue-id="${issueId}"]`).exists({ count: 1 }, 'the card is on the board once');
		})
		.then('An error toast is shown', function () {
			assert.dom('[data-test-toast="err"]', document.body).exists('the error toast is shown');
		});
}
