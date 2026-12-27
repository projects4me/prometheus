import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { clearRender, click, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import useManualPollScheduler from 'prometheus/tests/helpers/manual-poll-scheduler';

class Row {
	@tracked status = 'queued';
	@tracked message = null;
	@tracked missingScopes = null;
}

/** The test rows of Gaia, as the component's service reads them; each test sets what Gaia answers */
class StubTestService extends Service {
	rows = [];
	latestRow = undefined;
	startError = null;
	rereads = 0;
	rereadError = false;

	async latest() {
		return this.latestRow;
	}

	async start() {
		if (this.startError) {
			throw this.startError;
		}
		let row = new Row();
		this.rows.push(row);
		return row;
	}

	async reread(row) {
		this.rereads++;
		if (this.rereadError) {
			throw new Error('offline');
		}
		return row;
	}
}

module('Integration | Component | integration/connection-test', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.owner.register('service:integration-connection-test', StubTestService);
		this.gaia = this.owner.lookup('service:integration-connection-test');
		this.scheduler = useManualPollScheduler(this.owner);
		this.shown = [];
		let shown = this.shown;
		this.owner.register('service:toasts', class extends Service {
			show(toast) {
				shown.push(toast);
			}
		});
		this.connection = { id: '7', status: 'needs_attention' };
		this.results = [];
		this.onResult = (row) => this.results.push(row.status);
		this.draw = () => render(hbs`<Integration::ConnectionTest @connection={{this.connection}} @canTest={{true}} @onResult={{this.onResult}} />`);
	});

	test('a passing test shows passed and the message, and tells the page', async function (assert) {
		await this.draw();
		await click('[data-test-test-start]');
		assert.dom('[data-test-test-running]').exists();
		assert.dom('[data-test-test-start]').isDisabled();
		this.gaia.rows[0].status = 'passed';
		this.gaia.rows[0].message = 'Credentials are valid.';
		await this.scheduler.run();
		await settled();
		assert.dom('[data-test-test-result="passed"]').includesText('Passed');
		assert.dom('[data-test-test-message]').includesText('Credentials are valid.');
		assert.dom('[data-test-test-scopes]').doesNotExist();
		assert.dom('[data-test-test-start]').isNotDisabled();
		assert.deepEqual(this.results, ['passed']);
	});

	test('a failed test lists the missing scopes, as a JSON string too', async function (assert) {
		await this.draw();
		await click('[data-test-test-start]');
		Object.assign(this.gaia.rows[0], { status: 'failed', message: 'The token lacks scopes.', missingScopes: '["repo","admin:hook"]' });
		await this.scheduler.run();
		await settled();
		assert.dom('[data-test-test-result="failed"]').includesText('Failed');
		assert.dom('[data-test-test-scopes] li').exists({ count: 2 });
		assert.dom('[data-test-test-scopes] li:first-child').hasText('repo');
		assert.deepEqual(this.results, ['failed']);
	});

	test('it says it is still working after 5 s and keeps polling', async function (assert) {
		await this.draw();
		await click('[data-test-test-start]');
		await this.scheduler.run();
		await this.scheduler.run();
		await settled();
		assert.dom('[data-test-test-slow]').doesNotExist('4 s');
		await this.scheduler.run();
		await settled();
		assert.dom('[data-test-test-slow]').exists('6 s');
		assert.true(this.scheduler.pending);
		assert.dom('[data-test-test-start]').isDisabled();
	});

	test('it gives up after 60 s and a late result is not polled for', async function (assert) {
		await this.draw();
		await click('[data-test-test-start]');
		for (let turn = 0; turn < 30; turn++) {
			await this.scheduler.run();
		}
		await settled();
		assert.dom('[data-test-test-gave-up]').includesText('when you come back');
		assert.false(this.scheduler.pending);
		assert.strictEqual(this.gaia.rereads, 30);
		assert.dom('[data-test-test-start]').isNotDisabled();
		assert.deepEqual(this.results, []);
	});

	test('a read that fails is tried again', async function (assert) {
		await this.draw();
		await click('[data-test-test-start]');
		this.gaia.rereadError = true;
		await this.scheduler.run();
		assert.true(this.scheduler.pending);
		this.gaia.rereadError = false;
		this.gaia.rows[0].status = 'passed';
		await this.scheduler.run();
		await settled();
		assert.dom('[data-test-test-result="passed"]').exists();
	});

	test('a rejected POST shows its message and leaves the button usable', async function (assert) {
		this.gaia.startError = { errors: [{ detail: 'Only a workspace admin may test integration connections.' }], messages: ['Only a workspace admin may test integration connections.'] };
		await this.draw();
		await click('[data-test-test-start]');
		assert.strictEqual(this.shown.length, 1);
		assert.strictEqual(this.shown[0].kind, 'error');
		assert.dom('[data-test-test-running]').doesNotExist();
		assert.dom('[data-test-test-start]').isNotDisabled();
		assert.false(this.scheduler.pending);
	});

	test('the newest test shows on open, and one still queued is waited for', async function (assert) {
		let done = new Row();
		Object.assign(done, { status: 'failed', message: 'Old result', missingScopes: ['repo'] });
		this.gaia.latestRow = done;
		await this.draw();
		assert.dom('[data-test-test-result="failed"]').exists();
		assert.dom('[data-test-test-scopes] li').hasText('repo');
		assert.false(this.scheduler.pending);
		await clearRender();

		this.gaia.latestRow = new Row();
		await this.draw();
		assert.dom('[data-test-test-running]').exists();
		assert.true(this.scheduler.pending);
	});

	test('leaving the page stops the polling', async function (assert) {
		await this.draw();
		await click('[data-test-test-start]');
		await this.scheduler.run();
		assert.true(this.scheduler.pending);
		await clearRender();
		assert.false(this.scheduler.pending);
		assert.deepEqual(this.results, []);
	});

	test('leaving the page while the POST is in flight starts no polling', async function (assert) {
		let release;
		this.gaia.start = () => new Promise((resolve) => (release = () => resolve(new Row())));
		await this.draw();
		click('[data-test-test-start]');
		await new Promise((resolve) => setTimeout(resolve, 0));
		await clearRender();
		release();
		await settled();
		assert.false(this.scheduler.pending);
	});

	test('a page refresh that fails after a result shows an error toast', async function (assert) {
		this.onResult = async () => {
			throw new Error('offline');
		};
		await this.draw();
		await click('[data-test-test-start]');
		this.gaia.rows[0].status = 'passed';
		await this.scheduler.run();
		await settled();
		assert.dom('[data-test-test-result="passed"]').exists();
		assert.strictEqual(this.shown.length, 1);
		assert.strictEqual(this.shown[0].kind, 'error');
	});

	test('a row queued longer than the give-up window is not waited for', async function (assert) {
		let lost = new Row();
		lost.dateCreated = new Date(Date.now() - 10 * 60 * 1000).toISOString();
		this.gaia.latestRow = lost;
		await this.draw();
		assert.dom('[data-test-test-running]').doesNotExist();
		assert.false(this.scheduler.pending);
		assert.dom('[data-test-test-start]').isNotDisabled();
	});

	test('without the right to test there is no button', async function (assert) {
		await render(hbs`<Integration::ConnectionTest @connection={{this.connection}} @canTest={{false}} />`);
		assert.dom('[data-test-test-start]').doesNotExist();
	});
});
