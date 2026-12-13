import { module, test } from 'qunit';
import Service from '@ember/service';
import { setupTest } from 'ember-qunit';

module('Unit | Controller | app/role/page permission save', function (hooks) {
    setupTest(hooks);

    let toasts;

    hooks.beforeEach(function () {
        toasts = [];
        this.owner.register('service:toasts', class extends Service {
            show(options) {
                toasts.push(options);
            }
        });
    });

    function permission(name) {
        return { moduleName: 'project', resourceName: name, resourceAlias: name, roleId: 'r1' };
    }

    function setup(owner, permissions, failing = {}) {
        let calls = [];
        owner.register('service:bulk', class extends Service {
            async save(items, { onProgress } = {}) {
                calls.push(items);
                const results = {};
                items.forEach((item, index) => {
                    results[item.id] = failing[item.id] ? { error: failing[item.id] } : {};
                    onProgress?.(index + 1, items.length);
                });
                return results;
            }
        });
        const controller = owner.lookup('controller:app.role.page');
        controller.model = { id: 'r1', permissions };
        controller.getChangedPermissions = () => permissions;
        controller.syncListCardCoverage = () => {};
        controller.calls = calls;
        return controller;
    }

    test('it saves every changed permission in one bulk call', async function (assert) {
        const permissions = [permission('a'), permission('b'), permission('c')];
        const controller = setup(this.owner, permissions);

        await controller.savePermissions();

        assert.strictEqual(controller.calls.length, 1, 'one bulk call');
        assert.strictEqual(controller.calls[0].length, 3, 'with every changed permission');
        assert.strictEqual(toasts.length, 1, 'one message');
        assert.strictEqual(toasts[0].kind, 'success', 'the save is reported as a success');
        assert.strictEqual(controller.failedCount, 0, 'nothing failed');
    });

    test('it keeps the refused permission and its message when one request fails', async function (assert) {
        const permissions = [permission('a'), permission('b'), permission('c')];
        const controller = setup(this.owner, permissions, { b: { detail: { suggestion: 'Not allowed' } } });

        await controller.savePermissions();

        assert.strictEqual(controller.failedCount, 1, 'one permission failed');
        assert.deepEqual(controller.permissionMessages, { b: 'Not allowed' }, 'Gaia message is kept for the refused one');
        assert.strictEqual(toasts.length, 1, 'the batch ends with a single message');
    });
});
