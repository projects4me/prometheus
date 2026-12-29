import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Serializer | integrationconnection', function (hooks) {
	setupTest(hooks);

	function read(store, id, attributes) {
		store.push(store.normalize('integrationconnection', { type: 'integrationconnection', id, attributes }));
		return store.peekRecord('integrationconnection', id);
	}

	test('config and limits sent as JSON text are parsed at the top level only', function (assert) {
		const store = this.owner.lookup('service:store');
		let record = read(store, 'a', { config: '{"owner":"acme","port":"123"}', limits: '{"rate":5}' });
		assert.deepEqual(record.config, { owner: 'acme', port: '123' }, 'nested text values stay text');
		assert.deepEqual(record.limits, { rate: 5 });
	});

	test('objects are kept as they are', function (assert) {
		const store = this.owner.lookup('service:store');
		let record = read(store, 'b', { config: { owner: 'acme' }, limits: { rate: 5 } });
		assert.deepEqual(record.config, { owner: 'acme' });
		assert.deepEqual(record.limits, { rate: 5 });
	});

	test('empty or invalid text becomes {} for config and null for limits', function (assert) {
		const store = this.owner.lookup('service:store');
		let empty = read(store, 'c', { config: '', limits: '' });
		assert.deepEqual(empty.config, {});
		assert.strictEqual(empty.limits, null);
		let invalid = read(store, 'd', { config: '{oops', limits: '[1,2]' });
		assert.deepEqual(invalid.config, {});
		assert.strictEqual(invalid.limits, null);
	});

	test('attributes missing from the payload are left alone', function (assert) {
		const store = this.owner.lookup('service:store');
		let record = read(store, 'e', { name: 'x' });
		assert.strictEqual(record.config, undefined);
		assert.strictEqual(record.limits, undefined);
	});

	test('saving sends config and limits as objects', function (assert) {
		const store = this.owner.lookup('service:store');
		let record = read(store, 'f', { config: '{"owner":"acme"}', limits: '{"rate":5}' });
		let attributes = record.serialize({ includeId: true }).data.attributes;
		assert.deepEqual(attributes.config, { owner: 'acme' });
		assert.deepEqual(attributes.limits, { rate: 5 });
		assert.notOk('effectiveLimits' in attributes, 'effectiveLimits is never sent');
	});
});
