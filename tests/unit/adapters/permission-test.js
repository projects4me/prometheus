import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Adapter | permission', function (hooks) {
    setupTest(hooks);

    test('saveRequestFor refuses to build a save request without roleId or allowed and omits id on POST', function (assert) {
        const store = this.owner.lookup('service:store');
        const adapter = store.adapterFor('permission');

        const missingRole = store.push({
            data: {
                id: 'syn-missing-role',
                type: 'permission',
                attributes: { resourceName: 'integrationinbox.eventType', roleId: '', allowed: 'write' }
            }
        });
        assert.throws(
            () => adapter.saveRequestFor(store, missingRole._createSnapshot(), 'POST'),
            /roleId/,
            'refuses to build a POST without roleId'
        );

        const missingAllowed = store.push({
            data: {
                id: 'syn-missing-allowed',
                type: 'permission',
                attributes: { resourceName: 'integrationinbox.payload', roleId: 'r1', allowed: '' }
            }
        });
        assert.throws(
            () => adapter.saveRequestFor(store, missingAllowed._createSnapshot(), 'POST'),
            /allowed/,
            'refuses to build a POST without allowed'
        );

        const validCreate = store.push({
            data: {
                id: 'syn-valid',
                type: 'permission',
                attributes: { resourceName: 'issue.create', roleId: 'r1', allowed: '0' }
            }
        });
        const postRequest = adapter.saveRequestFor(store, validCreate._createSnapshot(), 'POST');
        assert.strictEqual(postRequest.data.data.id, undefined, 'POST does not send the synthetic catalog id');
        assert.strictEqual(postRequest.data.data.attributes.roleId, 'r1', 'POST includes roleId');
        assert.strictEqual(postRequest.data.data.attributes.allowed, '0', 'POST includes allowed');

        const existing = store.push({
            data: {
                id: 'db-perm-1',
                type: 'permission',
                attributes: { resourceName: 'issue.create', roleId: 'r1', allowed: '1' }
            }
        });
        const patchRequest = adapter.saveRequestFor(store, existing._createSnapshot(), 'PATCH');
        assert.strictEqual(patchRequest.data.data.id, 'db-perm-1', 'PATCH keeps the persisted record id');
        assert.true(patchRequest.url.endsWith('/db-perm-1'), 'PATCH targets the persisted record URL');
    });
});
