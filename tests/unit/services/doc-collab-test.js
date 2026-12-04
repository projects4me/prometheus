import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupFakeDocCollab } from 'prometheus/tests/helpers/fake-doc-collab';
import { SCHEMA_VERSION } from 'deltos';

module('Unit | Service | doc-collab', function (hooks) {
  setupTest(hooks);

  module('without a collab URL', function () {
    test('is unavailable and does not open', function (assert) {
      let service = this.owner.lookup('service:doc-collab');
      let opened = 0;
      service.providerFactory = () => {
        opened += 1;
      };

      assert.false(service.available);
      assert.strictEqual(service.status, 'unavailable');
      assert.false(service.open('d1'));
      assert.strictEqual(opened, 0, 'no provider is created');
      assert.strictEqual(service.status, 'unavailable');
    });

    test('requests fail with unavailable', async function (assert) {
      let service = this.owner.lookup('service:doc-collab');

      await assert.rejects(service.nameVersion('Draft'), (error) => error.code === 'unavailable');
      assert.deepEqual(await service.restore('v1'), { ok: false, code: 'unavailable' });
    });
  });

  module('with a connection', function (hooks) {
    setupFakeDocCollab(hooks);

    hooks.beforeEach(function () {
      this.owner.lookup('service:session').data = { authenticated: { access_token: 'tok-1' } };
      this.service = this.owner.lookup('service:doc-collab');
      this.service.open('d1');
      this.service.simulateStatus('connected');
    });

    test('opens doc:<docId> with the current access token on its own Y.Doc', function (assert) {
      this.service.open('d1');
      let { options } = this.service.current;

      assert.strictEqual(options.url, 'ws://collab.test');
      assert.strictEqual(options.name, 'doc:d1');
      assert.strictEqual(options.token(), 'tok-1');
      assert.ok(options.document, 'a Y.Doc');
      assert.strictEqual(this.service.status, 'connecting');

      this.owner.lookup('service:session').data = { authenticated: { access_token: 'tok-2' } };
      assert.strictEqual(options.token(), 'tok-2', 'the token is read when the provider connects');

      this.service.simulateStatus('connected');
      assert.strictEqual(this.service.status, 'connected');
    });

    test('passes messages to subscribers until disposed and ignores unknown ones', function (assert) {
      let received = [];
      let dispose = this.service.on('saved', (message) => received.push(message));

      this.service.deliver({ type: 'saved' });
      this.service.deliver('not json');
      this.service.deliver({ type: 'propose' });
      dispose();
      this.service.deliver({ type: 'saved' });

      assert.deepEqual(received, [{ type: 'saved' }]);
    });

    test('a failing subscriber does not stop the others', function (assert) {
      let received = 0;
      let originalError = console.error;
      console.error = () => {};
      try {
        this.service.on('saved', () => {
          throw new Error('boom');
        });
        this.service.on('saved', () => (received += 1));
        this.service.deliver({ type: 'saved' });
      } finally {
        console.error = originalError;
      }
      assert.strictEqual(received, 1);
    });

    test('tracks readOnly from access messages', function (assert) {
      this.service.deliver({ type: 'access', readOnly: true, reason: 'locked' });
      assert.true(this.service.readOnly);
      this.service.deliver({ type: 'access', readOnly: false, reason: 'unlocked' });
      assert.false(this.service.readOnly);
    });

    test('nameVersion sends the trimmed name and resolves on version.named', async function (assert) {
      let promise = this.service.nameVersion('  Draft 1 ');
      assert.deepEqual(this.service.sent, [{ type: 'version.name', name: 'Draft 1' }]);

      this.service.answerVersionName({ versionId: 'v9' });
      assert.strictEqual(await promise, 'v9');
    });

    test('sendDecisionReason sends the trimmed reason, cut to 500 characters', function (assert) {
      assert.true(this.service.sendDecisionReason('s_1', '  Too long  '));
      assert.true(this.service.sendDecisionReason('s_2', 'x'.repeat(600)));

      assert.deepEqual(this.service.sent, [
        { type: 'decision.reason', suggestionId: 's_1', reason: 'Too long' },
        { type: 'decision.reason', suggestionId: 's_2', reason: 'x'.repeat(500) },
      ]);
    });

    test('sendDecisionReason sends nothing for an empty reason or an id-less call', function (assert) {
      assert.false(this.service.sendDecisionReason('s_1', ''));
      assert.false(this.service.sendDecisionReason('s_1', '   '));
      assert.false(this.service.sendDecisionReason('s_1', undefined));
      assert.false(this.service.sendDecisionReason('', 'why'));
      assert.deepEqual(this.service.sent, []);
    });

    test('sendDecisionReason drops the reason while the connection is not up', function (assert) {
      this.service.simulateStatus('connecting');

      assert.false(this.service.sendDecisionReason('s_1', 'why'));
      assert.deepEqual(this.service.sent, []);
    });

    test('nameVersion rejects with the version.failed code', async function (assert) {
      let promise = this.service.nameVersion('Draft');
      this.service.answerVersionName({ code: 'doc_locked' });

      await assert.rejects(promise, (error) => error.code === 'doc_locked');
    });

    test('nameVersion rejects an invalid name without sending', async function (assert) {
      await assert.rejects(this.service.nameVersion('   '), (error) => error.code === 'invalid');
      await assert.rejects(this.service.nameVersion('a'.repeat(201)), (error) => error.code === 'invalid');
      assert.deepEqual(this.service.sent, []);
    });

    test('nameVersion times out, and its late reply is not taken by the next request', async function (assert) {
      this.service.requestTimeoutMs = 5;
      let first = this.service.nameVersion('One');
      await assert.rejects(first, (error) => error.code === 'timeout');

      this.service.requestTimeoutMs = 15000;
      let second = this.service.nameVersion('Two');
      this.service.answerVersionName({ versionId: 'late-one' });
      this.service.answerVersionName({ versionId: 'v-two' });

      assert.strictEqual(await second, 'v-two');
    });

    test('restore sends a ref and resolves on the matching restore.result only', async function (assert) {
      let settled = false;
      let promise = this.service.restore('v1').then((result) => {
        settled = true;
        return result;
      });
      let [message] = this.service.sent;
      assert.strictEqual(message.type, 'restore');
      assert.strictEqual(message.versionId, 'v1');
      assert.strictEqual(typeof message.ref, 'string');

      this.service.deliver({ type: 'restore.result', ref: 'someone-else', ok: true, versionId: 'x' });
      await Promise.resolve();
      assert.false(settled, 'a reply with another ref is ignored');

      this.service.deliver({ type: 'restore.result', ref: message.ref, ok: true, versionId: 'r1' });
      assert.deepEqual(await promise, { ok: true, versionId: 'r1' });
    });

    test('restore resolves a failure with its code', async function (assert) {
      let promise = this.service.restore('v1');
      this.service.answerRestore({ code: 'not_found' });

      assert.deepEqual(await promise, { ok: false, code: 'not_found' });
    });

    test('restore times out', async function (assert) {
      this.service.requestTimeoutMs = 5;

      assert.deepEqual(await this.service.restore('v1'), { ok: false, code: 'timeout' });
    });

    test('4409 stops the provider', function (assert) {
      this.service.simulateStatus('connected');
      this.service.simulateClose(4409, 'schema too new');

      assert.true(this.service.current.disconnected, 'disconnect() on the websocket');
      assert.strictEqual(this.service.status, 'closed');
    });

    test('4401 does not reconnect and fails pending requests', async function (assert) {
      let restore = this.service.restore('v1');
      this.service.simulateClose(4401, 'access lost');

      assert.true(this.service.current.disconnected);
      assert.strictEqual(this.service.status, 'closed');
      assert.deepEqual(await restore, { ok: false, code: 'closed' });
    });

    test('a retryable close reads as connecting', function (assert) {
      this.service.simulateStatus('connected');
      this.service.simulateClose(4429, 'too many updates');

      assert.false(this.service.current.disconnected);
      assert.strictEqual(this.service.status, 'connecting');
    });

    test('requests fail with unavailable while connecting, without sending', async function (assert) {
      this.service.simulateClose(4429, 'too many updates');

      await assert.rejects(this.service.nameVersion('Draft'), (error) => error.code === 'unavailable');
      assert.deepEqual(await this.service.restore('v1'), { ok: false, code: 'unavailable' });
      assert.deepEqual(this.service.sent, []);
    });

    test('a send that throws fails the request and frees its place', async function (assert) {
      let provider = this.service.current.provider;
      let send = provider.sendStateless;
      provider.sendStateless = () => {
        throw new Error('socket gone');
      };

      await assert.rejects(this.service.nameVersion('One'), (error) => error.code === 'unavailable');
      assert.deepEqual(await this.service.restore('v1'), { ok: false, code: 'unavailable' });

      provider.sendStateless = send;
      let next = this.service.nameVersion('Two');
      this.service.answerVersionName({ versionId: 'v2' });
      assert.strictEqual(await next, 'v2', 'the next reply goes to the next request');
    });

    test('restore rejects an empty version id without sending', async function (assert) {
      assert.deepEqual(await this.service.restore(''), { ok: false, code: 'invalid' });
      assert.deepEqual(this.service.sent, []);
    });

    test('open() with an empty doc id opens nothing', function (assert) {
      assert.false(this.service.open(''));
      assert.strictEqual(this.service.current, null);
      assert.strictEqual(this.service.status, 'closed');
    });

    test('late events from a replaced connection do not touch the new one', async function (assert) {
      let old = this.service.current;
      this.service.open('d2');
      this.service.simulateStatus('connected');
      let pending = this.service.restore('v1');

      old.options.onSocketClose({ code: 4401, reason: 'access lost' });
      old.options.onStatus('disconnected');
      old.options.onStateless(JSON.stringify({ type: 'access', readOnly: true }));

      assert.true(old.destroyed);
      assert.false(this.service.current.disconnected);
      assert.strictEqual(this.service.status, 'connected');
      assert.false(this.service.readOnly);
      assert.strictEqual(this.service.docId, 'd2');

      let [message] = this.service.sent;
      this.service.deliver({ type: 'restore.result', ref: message.ref, ok: true, versionId: 'r1' });
      assert.deepEqual(await pending, { ok: true, versionId: 'r1' });
    });

    test('close() destroys the connection', async function (assert) {
      let connection = this.service.current;
      let pending = this.service.nameVersion('Draft');
      this.service.close();

      assert.true(connection.destroyed);
      assert.strictEqual(this.service.status, 'closed');
      assert.strictEqual(this.service.docId, null);
      await assert.rejects(pending, (error) => error.code === 'closed');
    });

    test('exposes the provider Y.Doc, its sync state and the schema version', function (assert) {
      let { options } = this.service.current;

      assert.strictEqual(this.service.ydoc, options.document, 'the Y.Doc the provider syncs');
      assert.false(this.service.synced);
      assert.strictEqual(this.service.schemaVersion, null);
      assert.false(this.service.schemaCompatible, 'not compatible before the schema message');

      this.service.deliver({ type: 'schema', version: SCHEMA_VERSION });
      options.onSynced(true);
      assert.true(this.service.synced);
      assert.strictEqual(this.service.schemaVersion, SCHEMA_VERSION);
      assert.true(this.service.schemaCompatible);

      this.service.deliver({ type: 'schema', version: SCHEMA_VERSION + 1 });
      assert.false(this.service.schemaCompatible, 'another schema version is not compatible');

      options.onSynced(false);
      assert.true(this.service.synced, 'stays synced through a reconnect');

      this.service.deliver({ type: 'schema', version: 'two' });
      assert.strictEqual(this.service.schemaVersion, null, 'a malformed version is not taken');
      assert.false(this.service.schemaCompatible);
    });

    test('a new connection or close() resets the Y.Doc, sync state and schema version', function (assert) {
      let first = this.service.current.options;
      this.service.deliver({ type: 'schema', version: 1 });
      first.onSynced(true);

      this.service.open('d2');
      assert.notStrictEqual(this.service.ydoc, first.document, 'a new Y.Doc');
      assert.false(this.service.synced);
      assert.strictEqual(this.service.schemaVersion, null);

      first.onSynced(true);
      assert.false(this.service.synced, 'a replaced connection does not report sync');

      this.service.close();
      assert.strictEqual(this.service.ydoc, null);
      assert.false(this.service.synced);
    });
  });
});
