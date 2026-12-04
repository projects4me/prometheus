import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { authenticateSession } from 'prometheus/tests/helpers/session';
import { advanceDocassist } from 'prometheus/mirage/helpers/docassist-scenario';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module('Unit | Service | doc-assist', function (hooks) {
  setupTest(hooks);
  setupMirage(hooks);

  hooks.beforeEach(function () {
    authenticateSession(this.owner);
    this.store = this.owner.lookup('service:store');
    this.service = this.owner.lookup('service:doc-assist');
    this.service.interval = 20;
    this.service.clearAfter = 60000;
    this.owner.lookup('service:current-user').set('user', { id: '1' });
    this.service.docId = '7';
    this.gets = [];
    this.server.pretender.handledRequest = (verb, path) => {
      if (verb === 'GET' && /\/docassist\/\d+/.test(path)) {
        this.gets.push(path);
      }
    };
  });

  hooks.afterEach(function () {
    this.service.unwatch();
  });

  async function create(context, status = 'queued') {
    let row = context.server.create('docassist', { docId: '7', projectId: '1', kind: 'review', status, requestedBy: '1' });
    return context.store.findRecord('docassist', row.id);
  }

  test('watch lists the open requests of the doc, not the finished ones or other docs', async function (assert) {
    this.server.create('docassist', { docId: '7', kind: 'ask', status: 'running', requestedBy: '1' });
    this.server.create('docassist', { docId: '7', kind: 'ask', status: 'done', requestedBy: '1' });
    this.server.create('docassist', { docId: '8', kind: 'ask', status: 'running', requestedBy: '1' });

    await this.service.watch('7');

    assert.deepEqual(this.service.requests.map((request) => request.status), ['running']);
  });

  test('it polls while a request is open, the latest response wins, and it stops when done', async function (assert) {
    let record = await create(this, 'queued');
    this.service.add(record);
    assert.strictEqual(this.service.requests[0].status, 'queued');

    await wait(60);
    assert.ok(this.gets.length >= 1, 'polled');

    advanceDocassist(this.server, record.id, 'running');
    await wait(80);
    assert.strictEqual(this.service.requests[0].status, 'running');

    advanceDocassist(this.server, record.id, 'done');
    await wait(80);
    assert.strictEqual(this.service.requests[0].status, 'done');

    let count = this.gets.length;
    await wait(80);
    assert.strictEqual(this.gets.length, count, 'no polling once nothing is open');
  });

  test('unwatch stops the polling and forgets the requests', async function (assert) {
    this.service.add(await create(this, 'running'));
    this.service.unwatch();
    let count = this.gets.length;
    await wait(80);
    assert.strictEqual(this.gets.length, count);
    assert.strictEqual(this.service.requests.length, 0);
  });

  test('a finished request clears after a while, and dismiss removes a chip at once', async function (assert) {
    let record = await create(this, 'done');
    this.service.clearAfter = 20;
    this.service.add(record);
    assert.strictEqual(this.service.requests.length, 1);
    await wait(60);
    assert.strictEqual(this.service.requests.length, 0, 'cleared after a while');

    this.service.clearAfter = 60000;
    this.service.add(record);
    this.service.dismiss(record.id);
    assert.strictEqual(this.service.requests.length, 0);
  });

  test('a request of another doc is not taken', async function (assert) {
    await this.service.watch('9');
    this.service.add(await create(this, 'queued'));
    assert.strictEqual(this.service.requests.length, 0);
  });

  test('a request added after unwatch is ignored', async function (assert) {
    let record = await create(this, 'queued');
    this.service.unwatch();
    this.service.add(record);
    assert.strictEqual(this.service.requests.length, 0);
  });
});
