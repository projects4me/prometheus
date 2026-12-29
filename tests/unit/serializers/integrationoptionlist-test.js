import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Serializer | integrationoptionlist', function (hooks) {
  setupTest(hooks);

  test('options and context sent as JSON text are parsed', function (assert) {
    let serializer = this.owner.lookup('serializer:integrationoptionlist');
    let model = this.owner.lookup('service:store').modelFor('integrationoptionlist');
    let result = serializer.normalize(model, {
      id: '1',
      type: 'integrationoptionlist',
      attributes: { options: '[{"value":"a","label":"A"}]', context: '{"project":"TEAM"}' }
    });
    assert.deepEqual(result.data.attributes.options, [{ value: 'a', label: 'A' }]);
    assert.deepEqual(result.data.attributes.context, { project: 'TEAM' });
  });

  test('unreadable text becomes an empty list and object', function (assert) {
    let serializer = this.owner.lookup('serializer:integrationoptionlist');
    let model = this.owner.lookup('service:store').modelFor('integrationoptionlist');
    let result = serializer.normalize(model, { id: '1', type: 'integrationoptionlist', attributes: { options: 'oops', context: '[1]' } });
    assert.deepEqual(result.data.attributes.options, []);
    assert.deepEqual(result.data.attributes.context, {});
  });
});
