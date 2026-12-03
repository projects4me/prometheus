import { module, test } from 'qunit';
import {
  normalizeVersionName,
  parseCollabMessage,
  restoreMessage,
  versionNameMessage,
} from 'prometheus/utils/docs/collab-messages';

module('Unit | Utility | docs/collab-messages', function () {
  test('parses known server messages', function (assert) {
    assert.deepEqual(parseCollabMessage('{"type":"schema","version":1}'), { type: 'schema', version: 1 });
    assert.deepEqual(parseCollabMessage('{"type":"access","readOnly":true,"reason":"locked"}'), {
      type: 'access',
      readOnly: true,
      reason: 'locked',
    });
    assert.deepEqual(parseCollabMessage('{"type":"restore.result","ref":"r","ok":true,"versionId":"v"}'), {
      type: 'restore.result',
      ref: 'r',
      ok: true,
      versionId: 'v',
    });
  });

  test('ignores payloads that are not a known message', function (assert) {
    assert.strictEqual(parseCollabMessage('not json'), null, 'not JSON');
    assert.strictEqual(parseCollabMessage(null), null, 'not a string');
    assert.strictEqual(parseCollabMessage('"schema"'), null, 'not an object');
    assert.strictEqual(parseCollabMessage('[{"type":"schema"}]'), null, 'an array');
    assert.strictEqual(parseCollabMessage('null'), null, 'null');
    assert.strictEqual(parseCollabMessage('{"version":1}'), null, 'no type');
    assert.strictEqual(parseCollabMessage('{"type":7}'), null, 'type not a string');
    assert.strictEqual(parseCollabMessage('{"type":"propose"}'), null, 'unknown type');
  });

  test('normalizes version names to 1 to 200 characters', function (assert) {
    assert.strictEqual(normalizeVersionName('  Draft 1 '), 'Draft 1');
    assert.strictEqual(normalizeVersionName('   '), null, 'empty after trim');
    assert.strictEqual(normalizeVersionName(''), null, 'empty');
    assert.strictEqual(normalizeVersionName(12), null, 'not a string');
    assert.strictEqual(normalizeVersionName('a'.repeat(200)), 'a'.repeat(200), '200 characters');
    assert.strictEqual(normalizeVersionName('a'.repeat(201)), null, '201 characters');
  });

  test('builds the client messages', function (assert) {
    assert.deepEqual(JSON.parse(versionNameMessage('Draft 1')), { type: 'version.name', name: 'Draft 1' });
    assert.deepEqual(JSON.parse(restoreMessage('v1', 'r1')), { type: 'restore', versionId: 'v1', ref: 'r1' });
  });
});
