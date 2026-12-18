/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';
import { setDocassistScenario, advanceDocassist } from 'prometheus/mirage/helpers/docassist-scenario';

const lastRequest = (context) => context.handled.at(-1);

module('Unit | Mirage | docassist handlers', function (hooks) {
	setupTest(hooks);
	setupMirage(hooks);

	hooks.beforeEach(function () {
		authenticateSession(this.owner);
		this.store = this.owner.lookup('service:store');
		this.handled = [];
		this.server.pretender.handledRequest = (verb, path, request) => this.handled.push(request);
	});

	async function request(context, attrs = {}) {
		const record = context.store.createRecord('docassist', { docId: '7', projectId: '1', kind: 'ask', prompt: 'Shorten it', requestedBy: '3', ...attrs });
		try {
			await record.save();
			return { record };
		} catch (error) {
			return { record, error };
		}
	}

	test('a create answers 202 with a queued row', async function (assert) {
		const { record, error } = await request(this);

		assert.notOk(error);
		assert.strictEqual(record.status, 'queued');
		assert.strictEqual(this.server.db.docassists.length, 1);
		assert.strictEqual(lastRequest(this).status, 202);
	});

	['user_rate', 'project_rate', 'user_budget', 'project_budget'].forEach((reason) => {
		test(`${reason} answers 429 and saves a rejected row`, async function (assert) {
			setDocassistScenario(this.server, reason, 5);
			const { error } = await request(this);

			assert.ok(error);
			const handled = lastRequest(this);
			assert.strictEqual(handled.status, 429);
			const body = JSON.parse(handled.responseText);
			assert.strictEqual(body.reason, reason);
			assert.strictEqual(body.limit, 5);
			assert.strictEqual(this.server.db.docassists.length, 1);
			assert.strictEqual(this.server.db.docassists[0].status, 'rejected');
			assert.strictEqual(this.server.db.docassists[0].reason, reason);
		});
	});

	[['ai_disabled', 422], ['ai_mode_off', 422], ['doc_locked', 423], ['ares_unavailable', 502], ['ares_refused', 502]].forEach(([scenario, status]) => {
		test(`${scenario} answers ${status} and saves no row`, async function (assert) {
			setDocassistScenario(this.server, scenario);
			const { error } = await request(this);

			assert.ok(error);
			assert.strictEqual(lastRequest(this).status, status);
			assert.strictEqual(error.errors?.[0]?.meta?.reason, scenario);
			assert.strictEqual(this.server.db.docassists.length, 0);
		});
	});

	test('get by id and the list filtered by doc and requester', async function (assert) {
		const mine = this.server.create('docassist', { docId: '7', requestedBy: '3' });
		this.server.create('docassist', { docId: '7', requestedBy: '4' });
		this.server.create('docassist', { docId: '8', requestedBy: '3' });

		const found = await this.store.findRecord('docassist', mine.id, { reload: true });
		assert.strictEqual(found.requestedBy, '3');

		const list = await this.store.query('docassist', { query: '(Docassist.docId : 7) AND (Docassist.requestedBy : 3)' });
		assert.strictEqual(list.length, 1);

		let failure = null;
		try {
			await this.store.findRecord('docassist', '999999', { reload: true });
		} catch (e) {
			failure = e;
		}
		assert.strictEqual(failure?.errors?.[0]?.title, 'Not Found');
	});

	test('advanceDocassist moves a row through its states', async function (assert) {
		const row = this.server.create('docassist');

		assert.strictEqual(advanceDocassist(this.server, row.id, 'running').status, 'running');
		assert.strictEqual(this.server.db.docassists[0].dateFinished, null);

		advanceDocassist(this.server, row.id, 'failed', 'ares_unavailable');
		assert.strictEqual(this.server.db.docassists[0].reason, 'ares_unavailable');
		assert.ok(this.server.db.docassists[0].dateFinished);

		advanceDocassist(this.server, row.id, 'done');
		assert.strictEqual(this.server.db.docassists[0].status, 'done');
		assert.throws(() => advanceDocassist(this.server, row.id, 'queued'));
	});
});
