import { module, test } from 'qunit';
import { isForeignSuggestion } from 'prometheus/utils/docs/owner-only';

module('Unit | Utility | docs/owner-only', function () {
  test('an ownerOnly suggestion made for someone else is foreign', function (assert) {
    assert.true(isForeignSuggestion({ ownerOnly: true, actedFor: '7' }, '8'));
    assert.true(isForeignSuggestion({ ownerOnly: true, actedFor: 7 }, undefined));
  });

  test('the owner, asked suggestions and missing attributes are not foreign', function (assert) {
    assert.false(isForeignSuggestion({ ownerOnly: true, actedFor: 7 }, '7'));
    assert.false(isForeignSuggestion({ ownerOnly: false, actedFor: '7' }, '8'));
    assert.false(isForeignSuggestion({ ownerOnly: true, actedFor: null }, '8'));
    assert.false(isForeignSuggestion(undefined, '8'));
  });
});
