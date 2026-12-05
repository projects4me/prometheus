/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';
import { failMnemosyne, seedMnemosyneStatus } from 'prometheus/mirage/route-handlers/mnemosyne';

module('Unit | Mirage | mnemosyne handlers', function (hooks) {
	setupTest(hooks);
	setupMirage(hooks);

	hooks.beforeEach(function () {
		authenticateSession(this.owner);
		this.service = this.owner.lookup('service:mnemosyne');
		seedMnemosyneStatus(this.server, 'w1', ['r1', 'r2', 'r3']);
		this.server.create('mnemosyne-repository', { id: 'other', workspaceId: 'w2' });
	});

	test('the status lists the workspace repositories in their three states', async function (assert) {
		const status = await this.service.repositoryStatus('w1');

		assert.deepEqual([...status.keys()], ['r1', 'r2', 'r3'], 'only the workspace repositories');
		assert.true(status.get('r1').credential.set);
		assert.strictEqual(status.get('r1').index.lastBuild.status, 'succeeded');
		assert.true(status.get('r1').index.indexedAt instanceof Date);
		assert.false(status.get('r2').credential.set);
		assert.strictEqual(status.get('r2').index.indexedAt, null);
		assert.strictEqual(status.get('r2').index.lastBuild, null);
		assert.true(status.get('r3').credential.set);
		assert.strictEqual(status.get('r3').index.lastBuild.status, 'failed');
	});

	test('setting and removing a credential shows in the status', async function (assert) {
		const { updatedAt } = await this.service.setCredential('r2', 'secret');
		assert.true(updatedAt instanceof Date);
		assert.true((await this.service.repositoryStatus('w1')).get('r2').credential.set);

		await this.service.removeCredential('r1');
		const r1 = (await this.service.repositoryStatus('w1')).get('r1');
		assert.false(r1.credential.set);
		assert.strictEqual(r1.credential.updatedAt, null);
	});

	test('the switch makes every endpoint answer 403 or 503', async function (assert) {
		failMnemosyne(this.server, 403);
		await assert.rejects(this.service.repositoryStatus('w1'), (error) => error.code === 'forbidden');
		await assert.rejects(this.service.setCredential('r1', 'secret'), (error) => error.code === 'forbidden');

		failMnemosyne(this.server, 503);
		await assert.rejects(this.service.removeCredential('r1'), (error) => error.code === 'unavailable');

		failMnemosyne(this.server, null);
		assert.strictEqual((await this.service.repositoryStatus('w1')).size, 3);
	});
});
