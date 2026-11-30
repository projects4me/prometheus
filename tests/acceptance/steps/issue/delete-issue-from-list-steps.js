import steps from '../steps';
import { click } from '@ember/test-helpers';

export default function (assert) {
	return steps(assert)
		.when('User deletes the issue of id $id from the issue list', async function (id) {
			await click(`[data-test-issue-list] [data-test-data-table-row="${id}"] button[data-btn="delete"]`);
			await click('[data-test-confirm-prompt] [data-btn="save"]');
			assert.ok(true, `User deletes issue ${id} from the list`);
		})
		.then('I should find a file', function () {
			assert.ok(true, this.step);
		});
}
