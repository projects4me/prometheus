/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusCreateController from 'prometheus/controllers/prometheus/create';
import { action, computed, set } from '@ember/object';
import { inject as controller } from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import {
    accessSplit, accessTier, actionTotals, coverageByRole, roleInitials, toCoverageEntries
} from 'prometheus/utils/role/access';
import { isUnsetPermission } from 'prometheus/utils/acl/effective-permission';

import { service } from '@ember/service';
import { confirmToast } from 'prometheus/utils/ui/confirm-toast';
/**
 * The role page controller.
 *
 * @class AppRolePageController
 * @namespace Prometheus.Controller
 * @extends Ember.Controller
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppRolePageController extends PrometheusCreateController {
    /**
     * The toasts service, where the page's messages are posted.
     *
     * @property toasts
     * @type {Prometheus.Services.ToastsService}
     * @public
     */
    @service toasts;

    /**
     * The role browser listed beside this page, whose row of the open role follows the changes made here
     *
     * @property roleListController
     * @type Prometheus.Controllers.App.Role
     * @public
     */
    @controller('app.role') roleListController;

    /**
     * Gaia's message for each permission it refused in the last save, by resource name.
     *
     * @property permissionMessages
     * @type {Object}
     * @protected
     */
    @tracked permissionMessages = {};

    /**
     * True while the changed permissions are being saved, so a second click on Save is ignored.
     *
     * @property isSavingPermissions
     * @type {Boolean}
     */
    @tracked isSavingPermissions = false;

    /**
     * The progress of the running save, from the bulk service's onProgress.
     *
     * @property savingProgress
     * @type {{done: Number, total: Number}}
     */
    @tracked savingProgress = { done: 0, total: 0 };

    /**
     * Bumped when Discard rolls permissions back, so the field access rows read their values again.
     *
     * @property permissionsRevision
     * @type {Number}
     */
    @tracked permissionsRevision = 0;

    /**
     * The count of changes that Gaia refused in the last save, shown in danger colour in the footer.
     *
     * @property failedCount
     * @type {Number}
     */
    @tracked failedCount = 0;

    /**
     * The bulk service, which saves the changed permissions in batches.
     *
     * @property bulk
     * @type {Prometheus.Services.BulkService}
     */
    @service bulk;

    /**
     * The open permissions tab, `actions` or `fields`.
     *
     * @property permissionsTab
     * @type {String}
     */
    @tracked permissionsTab = 'actions';

    /**
     * This flag is used to show or hide the modal dialog box for assigning
     * this role to a user via userrole.
     *
     * @property addUserroleDialog
     * @type bool
     * @for AppRolePageController
     * @private
     */
    @tracked addUserroleDialog = false;

    /**
     * Users selected in the add-member multi-select picker.
     *
     * @property selectedUsers
     * @type Array
     * @for AppRolePageController
     * @private
     */
    @tracked selectedUsers = [];

    /**
     * True while batch userrole assignments are being persisted.
     *
     * @property isAddingUserroles
     * @type Boolean
     * @for AppRolePageController
     * @private
     */
    @tracked isAddingUserroles = false;

    /**
     * Whether the View All role members modal is open.
     *
     * @property viewAllMembersDialog
     * @type bool
     * @for AppRolePageController
     * @private
     */
    @tracked viewAllMembersDialog = false;

    /**
     * Client-side search query for filtering members in the View All modal.
     *
     * @property membersSearchQuery
     * @type String
     * @for AppRolePageController
     * @private
     */
    @tracked membersSearchQuery = '';

    /**
     * Max members shown in the compact inline list before View All is offered.
     *
     * @property membersPreviewLimit
     * @type Number
     * @for AppRolePageController
     * @private
     */
    membersPreviewLimit = 10;

    /**
     * The app controller.
     *
     * @property appController
     * @type Prometheus.Controller.App
     * @for AppRolePageController
     * @private
     */
    @controller('app') appController;

    /**
     * First N userroles for the inline members preview.
     *
     * @property previewUserroles
     * @return {Array}
     */
    /**
     * Users eligible for role assignment (excludes current members).
     *
     * @property usersList
     * @return {Array}
     */
    @computed('userroles.[]', 'appController.usersList')
    get usersList() {
        let usersList = this.appController.usersList;
        return _.differenceWith(usersList, this.currentMembers, _.isEqual);
    }

    /**
     * Current role members formatted for relate field comparison.
     *
     * @property currentMembers
     * @return {Array}
     */
    get currentMembers() {
        let assignedUserIds = new Set(
            (this.userroles || [])
                .map((userrole) => {
                    let userId = userrole.userId ?? userrole.get?.('userId');
                    if (userId) {
                        return String(userId);
                    }

                    let user = userrole.user;
                    let resolvedUserId = user?.get?.('id') ?? user?.id;
                    return resolvedUserId ? String(resolvedUserId) : null;
                })
                .filter(Boolean)
        );

        return this.appController.usersList.filter((user) => assignedUserIds.has(String(user.value)));
    }

    @computed('userroles.[]', 'userroles.length', 'membersPreviewLimit')
    get previewUserroles() {
        let userroles = this.userroles || [];
        return userroles.slice(0, this.membersPreviewLimit);
    }

    /**
     * Whether membership exceeds the inline preview limit.
     *
     * @property showViewAllMembers
     * @return {Boolean}
     */
    @computed('userroles.length', 'membersPreviewLimit')
    get showViewAllMembers() {
        return (this.userroles?.length || 0) > this.membersPreviewLimit;
    }

    /**
     * Userroles listed in the View All modal, filtered by name/email search.
     *
     * @property filteredModalUserroles
     * @return {Array}
     */
    @computed('userroles.[]', 'userroles.length', 'membersSearchQuery')
    get filteredModalUserroles() {
        let userroles = this.userroles || [];
        let query = (this.membersSearchQuery || '').trim().toLowerCase();

        if (!query) {
            return userroles;
        }

        return userroles.filter((userrole) => {
            let user = userrole.user;
            let name = (user?.get?.('name') || user?.name || '').toLowerCase();
            let email = (user?.get?.('email') || user?.email || '').toLowerCase();
            return name.includes(query) || email.includes(query);
        });
    }

    /**
     * This object holds all of the information that we need to create our schema and also need to
     * render the template (in future).
     * @property metadata
     * @type Object
     * @for AppRolePageController
     * @protected
     */
    metadata = {
        sections: [
            {
                // The inline edits of the role name and description
                name: "roleCreate",
                fields: [
                    {
                        name: "name",
                        validations: { default: { type: "string", rules: [{ name: "required" }] } }
                    },
                    {
                        name: "description",
                        validations: { default: { type: "string", rules: [{ name: "required" }] } }
                    }
                ]
            },
            {
                name: "userroleCreate",
                fields: [
                    {
                        name: "userId",
                        validations: {
                            default: {
                                type: "string",
                                rules: [
                                    {
                                        name: "required"
                                    }
                                ]
                            }
                        }
                    }
                ]
            }
        ]
    }

    /**
     * This function is called on the initialization of the controller. In this function
     * we're calling setupSchema method in order to generate schema, by analyzing metadata
     * defined in the controller, that will be used to validate the form of the template.
     *
     * @method constructor
     * @public
     */
    constructor() {
        super(...arguments);
        this.setupSchema();
    }

    /**
     * What the Role box shows about the open role: its initials, access tier, the granted and denied percentages and
     * the number of action permissions granted, from the same coverage rules the role browser uses
     *
     * @property facts
     * @type Object
     * @public
     */
    @computed('model.{id,name}', 'model.permissions.@each.allowed')
    get facts() {
        let roleId = String(this.model?.id ?? '');
        let entries = toCoverageEntries(roleId, this.model?.permissions);
        let totals = actionTotals(entries);
        let split = accessSplit(totals.total ? (coverageByRole(entries)[roleId] ?? 0) : null);
        return {
            initials: roleInitials(this.model?.name),
            tier: split.known ? accessTier(split.granted) : 'none',
            known: split.known,
            granted: split.granted,
            denied: split.denied,
            allowed: totals.allowed,
            total: totals.total
        };
    }

    /**
     * Saves the changed permissions, from the Save button in the footer of the Permissions box
     *
     * @method savePermissions
     * @return {Promise}
     */
    @action savePermissions() {
        return this.updatePermission();
    }

    /**
     * Rolls the changed permissions back to their stored values, from the Discard button.
     *
     * @method discardPermissions
     */
    @action discardPermissions() {
        if (this.isSavingPermissions) {
            return;
        }
        this.getChangedPermissions().forEach((permission) => permission.rollbackAttributes());
        this.permissionMessages = {};
        this.failedCount = 0;
        this.permissionsRevision += 1;
    }

    /**
     * Clears the save feedback of the previous role when another role opens.
     *
     * @method resetPermissionSaveState
     */
    resetPermissionSaveState() {
        this.permissionMessages = {};
        this.failedCount = 0;
        this.savingProgress = { done: 0, total: 0 };
    }

    /**
     * The changed permissions, as the footer counts them.
     *
     * @property changedPermissions
     * @type {Array}
     */
    get changedPermissions() {
        return this.getChangedPermissions();
    }

    /**
     * This method update the given field's value and save the role model.
     *
     * @param {String} fieldToEdit
     * @param {String} value
     * @method editRole
     */
    @action editRole(fieldToEdit) {
        let _self = this;

        if (_.isEmpty(this.message?.roleCreate?.[fieldToEdit])
            && _self.hasChanged(this.model)
            && !_self.model.isSaving) {
            _self.model.save().then(() => {
                let successMessage = _self.intl.t('views.app.role.list.updated', { field: fieldToEdit, htmlSafe: true });
                this.toasts.show({ kind: 'success', text: successMessage });
            });
        }
    }

    /**
     * Role permissions grouped by module from resourceName (e.g. issue.get → module issue).
     *
     * @property permissions
     * @protected
     */
    @computed('model.permissions')
    get permissions() {
        let rolesPermissions = {};
        let permissions = this.model.permissions || [];

        permissions.forEach((permission) => {
            if (!permission.resourceName || !permission.resourceName.includes('.')) {
                return;
            }

            let [moduleName, ...actionParts] = permission.resourceName.split('.');
            let action = actionParts.join('.');
            permission.moduleName = moduleName;
            permission.resourceAlias = action;

            if (!rolesPermissions[moduleName]) {
                rolesPermissions[moduleName] = [];
            }
            rolesPermissions[moduleName].push(permission);
        });

        return rolesPermissions;
    }

    /**
     * Saves all changed permissions through the bulk service: POST for a permission without a stored row, PATCH
     * otherwise. Saved items become clean; a refused item keeps its value and shows Gaia's message on its control.
     *
     * @method updatePermission
     * @protected
     */
    async updatePermission() {
        let roleId = this.model?.id;
        let permissions = this.getChangedPermissions();

        if (this.isSavingPermissions || !roleId || !permissions.length) {
            return;
        }

        this.isSavingPermissions = true;
        this.permissionMessages = {};
        this.failedCount = 0;
        this.savingProgress = { done: 0, total: permissions.length };

        let items = permissions.map((permission) => {
            let isCreate = !permission.roleId;
            let item = {
                id: permission.resourceName,
                modelName: 'permission',
                record: permission,
                method: isCreate ? 'POST' : 'PATCH',
                isCreate,
                previousRoleId: permission.roleId
            };
            if (isCreate) {
                permission.roleId = roleId;
            }
            return item;
        });

        let results = {};
        try {
            results = await this.bulk.save(items, {
                onProgress: (done, total) => {
                    if (!this.isDestroying && !this.isDestroyed && this.model?.id === roleId) {
                        this.savingProgress = { done, total };
                    }
                }
            });
        } catch (error) {
            items.forEach((item) => {
                if (item.isCreate && !item.record.isDestroyed && !item.record.isDestroying) {
                    item.record.roleId = item.previousRoleId;
                }
            });
            if (!this.isDestroying && !this.isDestroyed) {
                if (this.model?.id === roleId) {
                    this.failedCount = items.length;
                }
                this.toasts.show({ kind: 'error', text: this.errorMessageFor(error) });
            }
            return;
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.isSavingPermissions = false;
            }
        }

        let isActiveRole = !this.isDestroying && !this.isDestroyed && this.model?.id === roleId;
        let messages = {};
        let replaced = new Map();
        items.forEach((item) => {
            let result = results[item.id];
            let error = result?.error;
            let recordAlive = !item.record.isDestroyed && !item.record.isDestroying;
            if (recordAlive && error) {
                if (item.isCreate) {
                    // still without a stored row: the next save must POST it again
                    item.record.roleId = item.previousRoleId;
                }
                if (isActiveRole) {
                    messages[item.id] = this.errorMessageFor(error);
                }
            } else if (item.isCreate && result?.record && result.record !== item.record) {
                replaced.set(item.record, result.record);
            }
        });

        replaced.forEach((_, placeholder) => {
            if (!placeholder.isDestroyed && !placeholder.isDestroying) {
                placeholder.rollbackAttributes?.();
            }
        });

        if (!isActiveRole) {
            return;
        }

        if (replaced.size) {
            let nextPermissions = Array.from(this.model.permissions).map(
                (permission) => replaced.get(permission) || permission
            );
            set(this.model, 'permissions', nextPermissions);
        }

        this.permissionMessages = messages;
        this.failedCount = Object.keys(messages).length;
        this.permissionsRevision += 1;

        // Refresh list-card access % from the role's current permission catalog.
        this.syncListCardCoverage();
        this.showMessages(items.length, this.failedCount);
    }

    /**
     * The message Gaia gave for a refused permission.
     *
     * @method errorMessageFor
     * @param {Error} error
     * @return {String}
     */
    errorMessageFor(error) {
        return error?.detail?.suggestion || error?.detail?.message || error?.message || this.intl.t('views.app.role.tabs.permission.failed');
    }

    /**
     * Push this role's permissions into the list controller so card coverage
     * updates without leaving the detail view.
     *
     * @method syncListCardCoverage
     * @private
     */
    syncListCardCoverage() {
        let listController = this.roleListController;
        let role = this.model;
        if (!listController || !role || typeof listController.syncRoleCoverage !== 'function') {
            return;
        }
        listController.syncRoleCoverage(role.id, role.permissions);
    }

    /**
     * Changed permissions that should be persisted on save.
     *
     * @method getChangedPermissions
     * @returns {Array}
     */
    getChangedPermissions() {
        const permissions = (this.model?.permissions || []).reduce((changed, permission) => {
            if ((permission.hasDirtyAttributes || permission.isError) && !isUnsetPermission(permission.allowed)) {
                changed.push(permission);
            }
            return changed;
        }, []);
        return permissions;
    }

    /**
     * One toast once all changed permissions are saved: success, or how many were not saved.
     *
     * @method showMessages
     * @param {Number} total
     * @param {Number} failed
     */
    showMessages(total, failed) {
        if (failed) {
            this.toasts.show({ kind: 'error', text: this.intl.t('views.app.role.tabs.permission.notSaved', { failed, total }) });
            return;
        }
        this.toasts.show({ kind: 'success', text: this.intl.t('views.app.role.tabs.permission.updated') });
    }

    /**
     * Open a permission tab.
     *
     * @method setPermissionsTab
     * @param {String} name
     */
    @action setPermissionsTab(name) {
        this.permissionsTab = name;
    }

    /**
     * Remove a user's role assignment.
     *
     * @method deleteUserrole
     * @param {Prometheus.Model.Userrole} userrole
     */
    @action deleteUserrole(userrole) {
        Logger.debug('App.Role.Page->deleteUserrole');
        let _self = this;

        let deleting = confirmToast(_self.toasts, {
            text: _self.intl.t("views.app.role.tabs.user.confirmdelete", {
                user: userrole.user.get('name'), htmlSafe: true }),
            actionLabel: _self.intl.t("global.form.confirmcancel", { htmlSafe: true }).toString(),
            onConfirm: () => {
                deleting.update({
                    text: _self.intl.t('views.app.module.list.delete.deleting', { moduleName: _self.intl.t('global.module.singular.role') }),
                    kind: 'info',
                    duration: 0
                });
                userrole.destroyRecord().then(function () {
                    _self.set('userroles', _self.userroles.filter((item) => item !== userrole));
                    _self.syncListMembers();
                    return deleting.update({
                        text: _self.intl.t("global.form.deleted", { htmlSafe: true }).toString(),
                        kind: 'success',
                    });
                }, function (error) {
                    userrole.rollbackAttributes();
                    return deleting.update({
                        text: error?.detail?.error || error?.message || _self.intl.t('views.app.module.list.delete.error', { moduleName: _self.intl.t('global.module.singular.role') }),
                        kind: 'error'
                    });
                });
            }
        });

        Logger.debug('App.Role.Page->deleteUserrole');
    }

    /**
     * Show the add userrole modal dialog box.
     *
     * @method showAddUserroleDialog
     * @protected
     */
    @action showAddUserroleDialog(event) {
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }
        this.addUserroleDialog = true;
    }

    /**
     * Open the View All members modal with a cleared search field.
     *
     * @method showViewAllMembersDialog
     * @protected
     */
    @action showViewAllMembersDialog(event) {
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }
        this.membersSearchQuery = '';
        this.viewAllMembersDialog = true;
    }

    /**
     * Hide the add userrole modal.
     *
     * @method removeModal
     * @protected
     */
    @action removeModal() {
        if (this.isDestroyed || this.isDestroying) return;
        this.addUserroleDialog = false;
        this.selectedUsers = [];
    }

    /**
     * Hide the View All members modal and clear search.
     *
     * @method removeViewAllMembersModal
     * @protected
     */
    @action removeViewAllMembersModal() {
        if (this.isDestroyed || this.isDestroying) return;
        this.viewAllMembersDialog = false;
        this.membersSearchQuery = '';
    }

    /**
     * Assign this role to a user via userrole.
     *
     * @method addUserrole
     * @protected
     */
    @action async addUserrole() {
        Logger.debug('AppRolePageController:addUserrole()');
        let _self = this;
        let selectedUsers = _self.selectedUsers;

        if (selectedUsers?.length > 0) {
            await _self._addUserroles(selectedUsers);
            _self.selectedUsers = [];
        } else {
            _self.toasts.show({ kind: 'error', text: _self.intl.t('views.app.role.tabs.user.userrole.missing') });
        }

        _self.removeModal();
        Logger.debug('-AppRolePageController:addUserrole()');
    }

    /**
     * Persist one or more userrole assignments.
     *
     * @param {Array} selectedUsers
     */
    async _addUserroles(selectedUsers) {
        let _self = this;
        _self.isAddingUserroles = true;

        try {
            const results = await Promise.allSettled(
                selectedUsers.map(async (selectedUser) => {
                    let userrole = _self.store.createRecord('userrole', {
                        roleId: _self.model.id,
                        userId: selectedUser.value
                    });

                    try {
                        let data = await userrole.save();
                        Logger.debug('A new userrole has been saved');

                        let user = _self.store.peekRecord('user', data.userId);
                        data.user = user;
                        _self.set('userroles', [..._self.userroles, data]);

                        _self.toasts.show({ kind: 'success', text: _self.intl.t('views.app.role.tabs.user.userrole.created', {
                                user: user?.get('name')
                            }) });
                    } catch (error) {
                        userrole.unloadRecord();
                        throw error;
                    }
                })
            );

            results.forEach((result) => {
                if (result.status === 'rejected') {
                    let error = result.reason;

                    if (error?.errors) {
                        error.errors.forEach((message) => {
                            this.toasts.show({ kind: 'error', text: message });
                        });
                    } else {
                        _self.errorManager.handleError(error);
                    }
                }
            });
        } finally {
            _self.isAddingUserroles = false;
            _self.syncListMembers();
        }
    }

    /**
     * Push this role's members into the role browser so its row shows them without reloading the list
     *
     * @method syncListMembers
     * @private
     */
    syncListMembers() {
        if (this.isDestroying || this.isDestroyed || !this.model) {
            return;
        }
        this.roleListController?.syncRoleMembers(this.model.id, this.userroles);
    }

    /**
     * Delete a role after a toast confirmation. The role browser reloads its page without the role and, when the
     * deleted role was open, the roles index opens the first listed role.
     *
     * @method deleteRole
     * @param {Prometheus.Models.Role} role
     * @public
     */
    @action deleteRole(role) {
        Logger.debug('App.Role.Page->deleteRole');
        let _self = this;
        let moduleTranslated = _self.intl.t('global.module.singular.role');

        let deleting = confirmToast(_self.toasts, {
            text: _self.intl.t('views.app.module.list.delete.message', {
                moduleName: moduleTranslated,
                name: role.name, htmlSafe: true }),
            actionLabel: _self.intl.t('views.app.module.list.delete.confirmDelete', {
                        moduleName: moduleTranslated, htmlSafe: true }).toString(),
            onConfirm: () => {
                deleting.update({
                    text: _self.intl.t('views.app.module.list.delete.deleting', {
                        moduleName: moduleTranslated
                    }),
                    kind: 'info',
                    duration: 0
                });

                let roleId = String(role.id);
                let wasOpen = String(_self.model?.id) === roleId;
                return role.destroyRecord().then(function () {
                    deleting.update({
                        text: _self.intl.t('views.app.module.list.delete.deleted', {
                            moduleName: moduleTranslated
                        }),
                        kind: 'success',
                        duration: 3000
                    });
                    return _self.roleListController.roleDeleted(roleId);
                }).then(function () {
                    if (wasOpen && !_self.isDestroying && !_self.isDestroyed) {
                        _self.router.transitionTo('app.role');
                    }
                }, function (error) {
                    let detail = error?.detail || {};
                    let errorMessage = detail.error || error?.message;
                    let suggestion = detail.suggestion;
                    let message = suggestion
                        ? `${errorMessage} | ${suggestion}`
                        : errorMessage || _self.intl.t('views.app.module.list.delete.error', { moduleName: moduleTranslated });

                    return deleting.update({
                        text: message,
                        kind: 'error'
                    });
                });
            }
        });

        Logger.debug('-App.Role.Page->deleteRole');
    }
}
