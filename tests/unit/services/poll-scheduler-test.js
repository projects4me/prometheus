import { module, test } from 'qunit';
import { waitUntil } from '@ember/test-helpers';
import { setupTest } from 'ember-qunit';

module('Unit | Service | poll-scheduler', function (hooks) {
  setupTest(hooks);

  test('it runs the call after the delay and is then no longer pending', async function (assert) {
    let service = this.owner.lookup('service:poll-scheduler');
    let calls = 0;
    service.schedule(() => calls++, 5);
    assert.true(service.pending);
    await waitUntil(() => calls === 1, { timeout: 5000 });
    assert.false(service.pending);
  });

  test('a new call replaces the pending one', async function (assert) {
    let service = this.owner.lookup('service:poll-scheduler');
    let ran = [];
    service.schedule(() => ran.push('first'), 5);
    service.schedule(() => ran.push('second'), 5);
    await waitUntil(() => ran.length > 0, { timeout: 5000 });
    assert.deepEqual(ran, ['second']);
  });

  test('cancel drops the pending call', function (assert) {
    let service = this.owner.lookup('service:poll-scheduler');
    service.schedule(() => assert.ok(false, 'must not run'), 5);
    service.cancel();
    assert.false(service.pending);
  });
});
