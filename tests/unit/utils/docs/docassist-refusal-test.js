import { module, test } from 'qunit';
import { docassistRefusal } from 'prometheus/utils/docs/docassist-refusal';

const refused = (meta) => ({ errors: [{ meta }] });

module('Unit | Utility | docs/docassist-refusal', function () {
  test('maps each reason to its message key and carries the limit', function (assert) {
    assert.deepEqual(docassistRefusal(refused({ reason: 'user_rate', limit: 5 })), { key: 'userRate', values: { limit: 5 } });
    assert.strictEqual(docassistRefusal(refused({ reason: 'project_budget' })).key, 'projectBudget');
    assert.strictEqual(docassistRefusal(refused({ reason: 'ai_disabled' })).key, 'aiDisabled');
    assert.strictEqual(docassistRefusal(refused({ reason: 'ai_mode_off' })).key, 'aiModeOff');
    assert.strictEqual(docassistRefusal(refused({ reason: 'doc_locked' })).key, 'docLocked');
    assert.strictEqual(docassistRefusal(refused({ reason: 'ares_unavailable' })).key, 'aresUnavailable');
    assert.strictEqual(docassistRefusal(refused({ reason: 'ares_refused' })).key, 'aresRefused');
  });

  test('an unknown reason or a failure without one reads as the generic message', function (assert) {
    assert.strictEqual(docassistRefusal(refused({ reason: 'weird' })).key, 'generic');
    assert.strictEqual(docassistRefusal(new Error('network')).key, 'generic');
    assert.strictEqual(docassistRefusal(undefined).key, 'generic');
  });
});
