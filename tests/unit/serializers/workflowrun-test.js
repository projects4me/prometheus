import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Serializer | workflowrun', function (hooks) {
	setupTest(hooks);

	function read(store, id, inputs) {
		store.push(store.normalize('workflowrun', { type: 'workflowrun', id, attributes: { inputs } }));
		return store.peekRecord('workflowrun', id);
	}

	test('inputs sent as JSON text are parsed at the top level', function (assert) {
		const store = this.owner.lookup('service:store');
		assert.deepEqual(read(store, 'a', '{"event":{"issue":{"key":"AGA-1"}}}').inputs, { event: { issue: { key: 'AGA-1' } } });
	});

	test('objects stay as they are and other text stays text', function (assert) {
		const store = this.owner.lookup('service:store');
		assert.deepEqual(read(store, 'b', { a: 1 }).inputs, { a: 1 });
		assert.strictEqual(read(store, 'c', '123').inputs, '123');
		assert.strictEqual(read(store, 'd', 'not json').inputs, 'not json');
	});
});
