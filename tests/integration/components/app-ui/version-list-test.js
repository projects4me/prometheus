import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';

/**
 * A `Y-m-d H:i:s` UTC stamp the given minutes ago, but never before today's UTC midnight when it is meant to be today
 * (under a day ago): the versions are grouped by the user's day (UTC here), so "1 minute ago" just after midnight
 * would land on Yesterday.
 */
const stamp = (minutes) => {
	let now = Date.now();
	let at = now - minutes * 60000;
	if (minutes < 24 * 60) {
		let midnight = new Date(now);
		midnight.setUTCHours(0, 0, 0, 0);
		at = Math.max(at, midnight.getTime());
	}
	return new Date(at).toISOString().slice(0, 19).replace('T', ' ');
};

module('Integration | Component | app-ui/version-list', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.requests = 0;
		this.versions = [
			{ id: '1', kind: 'auto', createdUserName: 'Jane Writer', dateCreated: stamp(1) },
			{ id: '2', kind: 'named', name: 'First draft', createdUserName: 'Jane Writer', dateCreated: stamp(3 * 24 * 60) }
		];
		let test = this;
		this.owner.register(
			'service:store',
			class extends Service {
				async query() {
					test.requests++;
					if (test.fail) {
						throw new Error('failed');
					}
					return test.versions;
				}
			}
		);
		this.owner.register('service:current-user', class extends Service { user = { timezone: 'UTC' }; });
		this.set('filter', 'all');
		this.set('selected', null);
		this.set('picked', []);
		this.set('onFilter', (filter) => this.set('filter', filter));
		this.set('onSelect', (version) => this.picked.push(version.id));
	});

	const template = hbs`<AppUi::VersionList @docId="7" @filter={{this.filter}} @selectedId={{this.selected}} @onFilter={{this.onFilter}} @onSelect={{this.onSelect}} />`;

	test('it groups the versions by day and labels the kinds', async function (assert) {
		await render(template);
		assert.dom('[data-test-docs-versions-day]').exists({ count: 2 });
		assert.dom('[data-test-docs-versions-day-label]').hasText('Today');
		assert.dom('[data-test-docs-version-title]').exists({ count: 2 });
		assert.dom('[data-test-docs-version="1"] [data-test-docs-version-title]').hasText('Auto-saved');
		assert.dom('[data-test-docs-version="2"] [data-test-docs-version-title]').hasText('First draft');
		assert.dom('[data-test-docs-version="2"]').hasClass('app-ui-version-list__entry--named');
		assert.dom('[data-test-docs-version="1"]').doesNotHaveClass('app-ui-version-list__entry--named');
	});

	test('the Named filter reports the change and shows only named versions', async function (assert) {
		await render(template);
		await click('[data-test-docs-versions-filter-button="named"]');
		assert.dom('[data-test-docs-version]').exists({ count: 1 });
		assert.dom('[data-test-docs-version="2"]').exists();
	});

	test('a click on an entry reports it and the selected entry is highlighted', async function (assert) {
		this.set('selected', '2');
		await render(template);
		assert.dom('[data-test-docs-version="2"]').hasClass('is-selected');
		await click('[data-test-docs-version="1"]');
		assert.deepEqual(this.picked, ['1']);
	});

	test('it shows the no named versions state', async function (assert) {
		this.versions = [{ id: '1', kind: 'auto', dateCreated: stamp(1) }];
		this.set('filter', 'named');
		await render(template);
		assert.dom('[data-test-docs-versions-no-named]').exists();
	});

	test('it shows the empty state without versions', async function (assert) {
		this.versions = [];
		await render(template);
		assert.dom('[data-test-docs-versions-empty]').exists();
	});

	test('a failed load shows the error and Retry loads again', async function (assert) {
		this.fail = true;
		await render(template);
		assert.dom('[data-test-docs-versions-error]').exists();
		this.fail = false;
		await click('[data-test-docs-versions-retry]');
		assert.dom('[data-test-docs-versions-error]').doesNotExist();
		assert.dom('[data-test-docs-version]').exists({ count: 2 });
		assert.strictEqual(this.requests, 2);
	});
});
