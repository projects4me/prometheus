import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../../stub-services/current-user-stub';
import AclStub from '../../../stub-services/acl-stub';

module('Integration | Component | developer/demos/issue-quick-view', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		window.localStorage.removeItem('issue-quick-view-pinned');
		this.owner.register('service:current-user', CurrentUserStub);
		this.owner.register('service:acl', AclStub);
		this.owner.register('service:issue-relations', class extends Service { load = async () => ({}); });
		this.owner.register('service:store', class extends Service {
			peekAll() { return []; }
			async query() { return []; }
		});
		this.set('entry', { name: 'issue-quick-view', label: 'Issue quick view', status: 'experimental', summary: 's', usedIn: [] });
	});

	test('it shows the issue floating over the stand-in page', async function (assert) {
		await render(hbs`<Developer::Demos::IssueQuickView @entry={{this.entry}} />`);
		assert.dom('[data-test-demo-quick-view]').hasAttribute('data-test-issue-quick-view', 'floating');
		assert.dom('[data-test-demo-quick-view] [data-test-issue-quick-view-key]').hasText('DEMO-4752');
	});

	test('the controls pin it and switch it to read only and deleted', async function (assert) {
		await render(hbs`<Developer::Demos::IssueQuickView @entry={{this.entry}} />`);
		await click('[data-control-pinned]');
		assert.dom('[data-test-demo-quick-view]').hasAttribute('data-test-issue-quick-view', 'pinned');
		await click('[data-entry-controls] [data-state="read only"]');
		assert.dom('[data-test-issue-quick-view-read-only]').exists();
		await click('[data-entry-controls] [data-state="deleted"]');
		assert.dom('[data-test-issue-quick-view-deleted]').exists();
	});

	test('closing logs it and Open issue brings it back', async function (assert) {
		await render(hbs`<Developer::Demos::IssueQuickView @entry={{this.entry}} />`);
		await click('[data-test-demo-quick-view] [data-test-issue-quick-view-close]');
		assert.dom('[data-test-demo-quick-view]').doesNotExist();
		await click('[data-test-demo-quick-view-reopen]');
		assert.dom('[data-test-demo-quick-view]').exists();
	});
});
