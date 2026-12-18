import steps from '../steps';
import { click } from '@ember/test-helpers';
import { selectedItemSelector } from 'prometheus/tests/helpers/select';
import Settings from '../../../../mirage/helpers/acl-settings';

export const given = function () {
    return [
        {
            "There are $count userroles for role $roleId": (assert) => async function (count, roleId) {
                let total = parseInt(count, 10);
                let existingUsers = server.schema.users.all().models;
                let needed = Math.max(total - existingUsers.length, 0);
                if (needed > 0) {
                    server.createList('user', needed);
                }

                let users = server.schema.users.all().models;
                let userroles = server.createList('userrole', total);

                userroles.forEach((userrole, index) => {
                    let user = users[index % users.length];
                    userrole.update({
                        roleId: roleId,
                        userId: user.id,
                        user: user
                    });
                });
                assert.ok(true, `${count} userroles given to role ${roleId}`);
            }
        },
        {
            "ACL resolution mode is restrictive": (assert) => async function () {
                // The settings service reads the first systemsetting record, so this one wins.
                server.create('systemsetting', {
                    aclSettings: { ...Settings.aclSettings, resolutionMode: JSON.stringify('restrictive') }
                });
                assert.ok(true, 'ACL resolution mode is restrictive');
            }
        },
        {
            "There are catalog permissions for role $roleId": (assert) => async function (roleId) {
                let moduleActions = JSON.parse(Settings.aclSettings.moduleActions);
                moduleActions.forEach((moduleEntry) => {
                    (moduleEntry.actions || []).forEach((actionEntry) => {
                        server.create('permission', {
                            resourceName: actionEntry.resourceName,
                            roleId: String(roleId),
                            allowed: '1'
                        });
                    });
                });
                assert.ok(true, `Catalog permissions given to role ${roleId}`);
            }
        },
        {
            "Gaia returns numeric denies for role $roleId": (assert) => async function (roleId) {
                server.get('/permission', (schema, request) => {
                    if (String(request.queryParams.roleId) !== String(roleId)) {
                        return { data: [], meta: { count: 0 } };
                    }
                    return {
                        data: [
                            {
                                type: 'Permission',
                                id: 'perm-issue-delete',
                                attributes: { resourceName: 'issue.delete', allowed: 0, roleId: String(roleId) }
                            },
                            {
                                type: 'Permission',
                                id: 'perm-project-get',
                                attributes: { resourceName: 'project.get', allowed: 1, roleId: String(roleId) }
                            },
                            {
                                type: 'Permission',
                                id: 'perm-inbox-event',
                                attributes: { resourceName: 'integrationinbox.eventType', allowed: '', roleId: '' }
                            }
                        ],
                        meta: { count: 3 }
                    };
                });
                assert.ok(true, `Gaia returns numeric denies for role ${roleId}`);
            }
        }
    ];
}

export const when = function () {
    return [];
}

export const then = function () {
    return [
        {
            "Action permission $resourceName shows $label": (assert) => async function (resourceName, label) {
                assert.dom(selectedItemSelector(`[data-role="permission-actions"] [data-field="action-${resourceName}"]`))
                    .hasText(label, `Action permission ${resourceName} shows ${label}`);
            }
        },
        {
            "Field $field shows $label": (assert) => async function (field, label) {
                await click('[data-role="permissions"] [data-tab="fields"]');
                assert.dom(selectedItemSelector(`[data-role="permission-fields"] [data-field="field-access-issue.${field}"]`))
                    .hasText(label, `Field ${field} shows ${label}`);
            }
        },
        {
            "There are $permissionCount action permissions for issue module": (assert) => async function (permissionCount) {
                assert.dom('[data-role="permission-actions"] [data-permission-module="issue"] [data-module-resource]').exists({
                    count: parseInt(permissionCount, 10)
                });
            }
        },
        {
            "There are $permissionCount field permissions for issue module": (assert) => async function (permissionCount) {
                await click('[data-role="permissions"] [data-tab="fields"]');
                assert.dom('[data-role="permission-fields"] [data-permission-module="issue"] [data-module-resource]').exists({
                    count: parseInt(permissionCount, 10)
                });
            }
        }
    ];
}

export default function (assert) {
    return steps(assert);
}
