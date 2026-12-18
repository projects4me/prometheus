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

    function permission(name, overrides = {}) {
        return {
            moduleName: 'project',
            resourceName: name,
            resourceAlias: name,
            roleId: 'r1',
            allowed: '1',
            hasDirtyAttributes: true,
            ...overrides
        };
    }

    function setup(owner, permissions, failing = {}, savedRecords = {}) {
        let calls = [];
        owner.register('service:bulk', class extends Service {
            async save(items, { onProgress } = {}) {
                calls.push(items);
                const results = {};
                items.forEach((item, index) => {
                    if (failing[item.id]) {
                        results[item.id] = { error: failing[item.id] };
                    } else if (savedRecords[item.id]) {
                        results[item.id] = { record: savedRecords[item.id] };
                    } else {
                        results[item.id] = {};
                    }
                    onProgress?.(index + 1, items.length);
                });
                return results;
            }
        });
        const controller = owner.lookup('controller:app.role.page');
        controller.model = { id: 'r1', permissions };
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

    test('it skips dirty permissions with an empty allowed value', async function (assert) {
        const changed = permission('project.get', { allowed: '2' });
        const emptyUnset = permission('integrationinbox.eventType', { roleId: '', allowed: '', hasDirtyAttributes: true });
        const controller = setup(this.owner, [changed, emptyUnset]);

        await controller.savePermissions();

        assert.strictEqual(controller.calls.length, 1, 'one bulk call');
        assert.deepEqual(
            controller.calls[0].map((item) => item.id),
            ['project.get'],
            'only the permission with a non-empty allowed value is saved'
        );
        assert.strictEqual(emptyUnset.roleId, '', 'skipped permission is untouched');
    });

    test('it refuses to save when the role has no id', async function (assert) {
        const unset = permission('issue.create', { roleId: '', allowed: '0' });
        const controller = setup(this.owner, [unset]);
        controller.model = { id: '', permissions: [unset] };

        await controller.savePermissions();

        assert.strictEqual(controller.calls.length, 0, 'no bulk call is sent without a role id');
        assert.strictEqual(unset.roleId, '', 'roleId stays empty');
    });

    test('it restores original empty roleId when a create fails', async function (assert) {
        const unset = permission('issue.delete', { roleId: '', allowed: '0' });
        const controller = setup(this.owner, [unset], { 'issue.delete': { detail: { suggestion: 'Denied' } } });

        await controller.savePermissions();

        assert.strictEqual(unset.roleId, '', 'restores original empty string instead of null');
    });

    test('it replaces a created placeholder with the persisted record returned by the server', async function (assert) {
        let rolledBack = false;
        const placeholder = permission('issue.create', {
            id: 'syn-1',
            roleId: '',
            allowed: '0',
            rollbackAttributes() {
                rolledBack = true;
                this.hasDirtyAttributes = false;
            }
        });
        const persisted = permission('issue.create', {
            id: 'db-1',
            roleId: 'r1',
            allowed: '0',
            hasDirtyAttributes: false
        });
        const controller = setup(this.owner, [placeholder], {}, { 'issue.create': persisted });

        await controller.savePermissions();

        assert.strictEqual(controller.model.permissions[0], persisted, 'model.permissions holds the persisted record');
        assert.true(rolledBack, 'placeholder attributes were rolled back');
        assert.strictEqual(controller.changedPermissions.length, 0, 'no unsaved changes remain');
    });

    test('it restores original empty roleId and shows an error toast when bulk.save rejects', async function (assert) {
        const unset = permission('issue.delete', { roleId: '', allowed: '0' });
        this.owner.register('service:bulk', class extends Service {
            async save() {
                throw new Error('Cannot save permission without roleId');
            }
        });
        const controller = this.owner.lookup('controller:app.role.page');
        controller.model = { id: 'r1', permissions: [unset] };
        controller.syncListCardCoverage = () => {};

        await controller.savePermissions();

        assert.strictEqual(unset.roleId, '', 'restores original empty roleId after bulk.save rejection');
        assert.false(controller.isSavingPermissions, 'clears saving state');
        assert.strictEqual(controller.failedCount, 1, 'marks items as failed');
        assert.strictEqual(toasts.length, 1, 'shows one error toast');
        assert.strictEqual(toasts[0].kind, 'error', 'toast kind is error');
        assert.strictEqual(toasts[0].text, 'Cannot save permission without roleId', 'toast carries the error message');
    });

    test('it still reconciles store records when the active role changes mid-save', async function (assert) {
        let rolledBack = false;
        const placeholder = permission('issue.create', {
            id: 'syn-1',
            roleId: '',
            allowed: '0',
            rollbackAttributes() {
                rolledBack = true;
                this.hasDirtyAttributes = false;
            }
        });
        const failedCreate = permission('issue.delete', { roleId: '', allowed: '0' });
        const persisted = permission('issue.create', {
            id: 'db-1',
            roleId: 'r1',
            allowed: '0',
            hasDirtyAttributes: false
        });
        const otherRolePermissions = [permission('project.get', { roleId: 'r2', hasDirtyAttributes: false })];

        let resolveSave;
        this.owner.register('service:bulk', class extends Service {
            save() {
                return new Promise((resolve) => {
                    resolveSave = resolve;
                });
            }
        });
        const controller = this.owner.lookup('controller:app.role.page');
        controller.model = { id: 'r1', permissions: [placeholder, failedCreate] };
        controller.syncListCardCoverage = () => {};

        const savePromise = controller.savePermissions();
        controller.model = { id: 'r2', permissions: otherRolePermissions };
        resolveSave({
            'issue.create': { record: persisted },
            'issue.delete': { error: { detail: { suggestion: 'Denied' } } }
        });
        await savePromise;

        assert.strictEqual(failedCreate.roleId, '', 'failed create restores previousRoleId even after role switch');
        assert.true(rolledBack, 'created placeholder is rolled back even after role switch');
        assert.strictEqual(controller.model.permissions, otherRolePermissions, 'does not overwrite the new role permissions');
        assert.strictEqual(toasts.length, 0, 'does not show a toast for the previous role');
    });
});
