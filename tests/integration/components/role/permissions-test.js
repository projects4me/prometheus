import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import AclStub from '../../stub-services/acl-stub';

class SettingsStub extends Service {
    get() {
        return {
            resolutionMode: 'permissive',
            scopedResources: ['project.get'],
            apiOptions: { allow: '1', none: '0' },
            scopedApiOptions: { all: '1', members: '2', none: '0' }
        };
    }
}

const perm = (resourceName, allowed) => ({ resourceName, moduleName: resourceName.split('.')[0], resourceAlias: resourceName.split('.')[1], allowed });

module('Integration | Component | role/permissions', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:settings', SettingsStub);
        this.set('perms', {
            role: [perm('role.get', '0'), perm('role.name', 'none')],
            project: [perm('project.get', '0'), perm('project.name', 'none')],
            issue: [perm('issue.get', '0'), perm('issue.name', 'none')]
        });
        this.set('tab', 'actions');
        this.set('setTab', (name) => this.set('tab', name));
    });

    const draw = () => render(hbs`<Role::Permissions @permissionsByModule={{this.perms}} @activeTab={{this.tab}} @onTabChange={{this.setTab}} />`);

    test('Allow all sets non-System actions to their widest option and leaves System and fields', async function (assert) {
        await draw();
        await click('[data-role-allow-all]');

        assert.strictEqual(this.perms.project[0].allowed, '1');
        assert.strictEqual(this.perms.issue[0].allowed, '1');
        assert.strictEqual(this.perms.role[0].allowed, '0', 'System unchanged');
        assert.strictEqual(this.perms.issue[1].allowed, 'none', 'Fields tab untouched');
    });

    test('Deny all sets every action to None', async function (assert) {
        this.perms.issue[0].allowed = '1';
        this.perms.role[0].allowed = '1';
        await draw();
        await click('[data-role-deny-all]');

        assert.strictEqual(this.perms.issue[0].allowed, '0');
        assert.strictEqual(this.perms.role[0].allowed, '0');
    });

    test('the Fields tab sets Read & write or None and leaves actions', async function (assert) {
        this.set('tab', 'fields');
        await draw();
        await click('[data-role-allow-all]');

        assert.strictEqual(this.perms.issue[1].allowed, 'write');
        assert.strictEqual(this.perms.project[1].allowed, 'write');
        assert.strictEqual(this.perms.role[1].allowed, 'none', 'System skipped');
        assert.strictEqual(this.perms.issue[0].allowed, '0', 'Actions untouched');

        await click('[data-role-deny-all]');
        assert.strictEqual(this.perms.issue[1].allowed, 'none');
        assert.strictEqual(this.perms.role[1].allowed, 'none');
    });
});
