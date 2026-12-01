import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import EmberObject from '@ember/object';

module('Integration | Component | issue/assignee-select', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		const user = (id, name, accountStatus = 'active') =>
			EmberObject.create({ id, name, accountStatus });
		this.alice = user('1', 'Alice');
		this.bob = user('2', 'Bob');
		this.carol = user('3', 'Carol', 'inactive');
		this.members = [this.alice, this.bob, this.carol];
		this.saved = 0;
		this.issue = EmberObject.create({
			assignedTo: this.alice,
			assignee: '1',
			save: () => {
				this.saved++;
				return Promise.resolve();
			},
			rollbackAttributes() {
				this.set('assignedTo', this.oldAssignee);
			},
		});
	});

	test('it lists active members except the current assignee', async function (assert) {
		await render(hbs`<Issue::AssigneeSelect @issue={{this.issue}} @members={{this.members}} />`);

		assert.dom('[data-issue-assignee]').hasText('Alice');
		assert.dom('[data-issue-assignee-option]').exists({ count: 1 });
		assert.dom('[data-issue-assignee-option]').includesText('Bob');
	});

	test('it saves the chosen member and calls @onUpdated', async function (assert) {
		let updated = null;
		this.onUpdated = (issue) => (updated = issue);

		await render(hbs`<Issue::AssigneeSelect @issue={{this.issue}} @members={{this.members}} @onUpdated={{this.onUpdated}} />`);
		await click('[data-issue-assignee-option]');

		assert.equal(this.saved, 1, 'issue was saved');
		assert.equal(this.issue.assignee, '2');
		assert.equal(this.issue.assignedTo, this.bob);
		assert.strictEqual(updated, this.issue, '@onUpdated received the issue');
	});

	test('it rolls back when saving fails', async function (assert) {
		this.issue.oldAssignee = this.alice;
		this.issue.save = () => Promise.reject(new Error('fail'));

		await render(hbs`<Issue::AssigneeSelect @issue={{this.issue}} @members={{this.members}} />`);
		await click('[data-issue-assignee-option]');

		assert.equal(this.issue.assignedTo, this.alice, 'assignee rolled back');
	});

	test('compact mode renders the avatar trigger and opens the menu', async function (assert) {
		await render(hbs`<Issue::AssigneeSelect @issue={{this.issue}} @members={{this.members}} @compact={{true}} />`);

		assert.dom('[data-issue-assignee-toggle] [data-test-avatar][data-size="s"]').exists();
		assert.dom('[data-issue-assignee]').doesNotExist();
		await click('[data-issue-assignee-toggle]');
		assert.dom('[data-test-dropdown-menu]').hasClass('is-open');
		assert.dom('.app-ui-dropdown').hasClass('app-ui-dropdown--end', 'the compact menu lines up with the end edge');
	});

	test('picking an assignee closes the menu', async function (assert) {
		await render(hbs`<Issue::AssigneeSelect @issue={{this.issue}} @members={{this.members}} />`);
		await click('[data-test-dropdown-trigger]');
		assert.dom('[data-test-dropdown-menu]').hasClass('is-open');
		await click('[data-issue-assignee-option]');
		assert.dom('[data-test-dropdown-menu]').doesNotHaveClass('is-open');
	});
});
