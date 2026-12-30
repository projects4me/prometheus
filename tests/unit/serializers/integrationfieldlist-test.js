import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Serializer | integrationfieldlist', function (hooks) {
  setupTest(hooks);

  test('fields sent as JSON text are parsed, unreadable text becomes an empty list', function (assert) {
    let serializer = this.owner.lookup('serializer:integrationfieldlist');
    let model = this.owner.lookup('service:store').modelFor('integrationfieldlist');
    let parsed = serializer.normalize(model, {
      id: '1',
      type: 'integrationfieldlist',
      attributes: { fields: '[{"path":"issue.fields.customfield_10042.value","title":"Application","type":"string"}]' }
    });
    assert.strictEqual(parsed.data.attributes.fields[0].title, 'Application');
    let broken = serializer.normalize(model, { id: '2', type: 'integrationfieldlist', attributes: { fields: 'oops' } });
    assert.deepEqual(broken.data.attributes.fields, []);
  });
});
