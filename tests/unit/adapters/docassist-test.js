/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import ForbiddenError from 'prometheus/adapters/errors/forbidden-error';

module('Unit | Adapter | docassist', function (hooks) {
  setupTest(hooks);

  hooks.beforeEach(function () {
    this.adapter = this.owner.lookup('adapter:docassist');
  });

  test('keeps the code prefix as meta.reason for a 422 refusal', function (assert) {
    let aiDisabled = this.adapter._createErrorResponse(422, {
      status: 'ERROR',
      messages: ['ai_disabled: AI is not enabled for the project of the doc.'],
    });
    assert.strictEqual(aiDisabled.errors[0].status, '422');
    assert.strictEqual(aiDisabled.errors[0].title, 'Docassist refused');
    assert.strictEqual(aiDisabled.errors[0].detail, 'ai_disabled: AI is not enabled for the project of the doc.');
    assert.deepEqual(aiDisabled.errors[0].meta, { reason: 'ai_disabled', limit: undefined });

    let aiModeOff = this.adapter._createErrorResponse(422, {
      status: 'ERROR',
      messages: ['ai_mode_off: AI is off for this doc.'],
    });
    assert.strictEqual(aiModeOff.errors[0].meta.reason, 'ai_mode_off');
  });

  test('leaves other 422 responses to the application adapter', function (assert) {
    let plain = this.adapter._createErrorResponse(422, {
      status: 'ERROR',
      messages: ['Prompt is required', 'Doc is required'],
    });
    assert.deepEqual(plain.errors, [
      { status: '422', title: 'Unprocessable Entity', detail: 'Prompt is required' },
      { status: '422', title: 'Unprocessable Entity', detail: 'Doc is required' },
    ]);

    let withColon = this.adapter._createErrorResponse(422, {
      status: 'ERROR',
      messages: ['Invalid input: missing docId'],
    });
    assert.deepEqual(withColon.errors, [{ status: '422', title: 'Unprocessable Entity', detail: 'Invalid input: missing docId' }]);

    let empty = this.adapter._createErrorResponse(422, { status: 'ERROR', messages: [] });
    assert.deepEqual(empty.errors, [{ status: '422', title: 'Unprocessable Entity', detail: 'The request was rejected' }]);

    let errorField = this.adapter._createErrorResponse(422, { error: 'Unprocessable' });
    assert.deepEqual(errorField.errors, [{ status: '422', title: 'Unprocessable Entity', detail: 'Unprocessable' }]);
  });

  test('keeps 429 limit metadata and delegates plain 403 to the application adapter', function (assert) {
    let rateLimited = this.adapter._createErrorResponse(429, {
      status: 'ERROR',
      messages: ['user_rate'],
      reason: 'user_rate',
      limit: 5,
    });
    assert.deepEqual(rateLimited.errors[0].meta, { reason: 'user_rate', limit: 5 });

    let plainForbidden = this.adapter._createErrorResponse(403, { error: 'Forbidden' });
    assert.true(plainForbidden instanceof ForbiddenError);
  });
});
