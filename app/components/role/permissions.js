/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { getModuleScope } from 'prometheus/utils/acl/module-types';
import { widestPermissionValue } from 'prometheus/utils/acl/permission-options';
import { effectiveActionValue, effectiveFieldMode, resolveResolutionMode } from 'prometheus/utils/acl/effective-permission';

/**
 * Field ACL modes administered in the role UI. API stores one row per field
 * (`issue.subject` + allowed none|read|write); backend expands to get/create/update.
 */
const FIELD_ACCESS_NONE = 'none';
const FIELD_ACCESS_READ = 'read';
const FIELD_ACCESS_WRITE = 'write';

const MODULE_ACTIONS = ['get', 'create', 'update', 'delete'];

/**
 * Stable column order for module action rows.
 */
const ACTION_ORDER = {
    get: 0,
    create: 1,
    update: 2,
    delete: 3
};

/**
 * ACL module → views.app.{module}.fields translation tree.
 * Some ACL resources use a different key than the UI i18n module.
 */
const FIELD_LABEL_MODULE_ALIASES = {
    conversationroom: 'conversation'
};

/**
 * Ordered scopes rendered as sections on the role permissions page.
 *
 * @constant PERMISSION_SCOPES
 * @type {Array<{name: string, icon: string, hintKey: string|null}>}
 */
const PERMISSION_SCOPES = [
    {
        name: 'system',
        icon: 'cog',
        hintKey: 'views.app.role.tabs.permission.scope.systemHint'
    },
    {
        name: 'user',
        icon: 'user',
        hintKey: null
    },
    {
        name: 'project',
        icon: 'folder-open',
        hintKey: null
    }
];

/**
 * Renders Actions / Fields permission lists as dense module rows.
 * Each module is one horizontal row with its action or field controls inline.
 *
 * @class RolePermissionsComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class RolePermissionsComponent extends Component {

    @service intl;

    @service settings;

    /**
     * The ACL resolution mode a permission without a stored row follows (RBAC D-011).
     *
     * @property resolutionMode
     * @type {string}
     */
    get resolutionMode() {
        return resolveResolutionMode(this.settings.get('aclSettings'));
    }

    /**
     * The open tab, `actions` or `fields`, owned by the parent through `@activeTab`.
     *
     * @property activeTab
     * @type {string}
     */
    get activeTab() {
        return this.args.activeTab ?? 'actions';
    }

    /**
     * Asks the parent to open a tab.
     *
     * @method setActiveTab
     * @param {string} name
     */
    @action
    setActiveTab(name) {
        this.args.onTabChange?.(name);
    }

    /**
     * Bumped when field access modes change so getters recompute from dirty models.
     *
     * @property fieldAccessRevision
     * @type {number}
     */
    @tracked fieldAccessRevision = 0;

    /**
     * Scope section metadata for Actions / Fields tabs.
     *
     * @property permissionScopes
     * @type {Array<{name: string, icon: string, hintKey: string|null}>}
     */
    permissionScopes = PERMISSION_SCOPES;

    /**
     * All action permissions grouped as one row per module, each annotated with
     * its scope ('system' | 'user' | 'project').
     *
     * @returns {Array<{name: string, label: string, scope: string, controls: Array}>}
     */
    get actionPermissionModules() {
        return this.groupPermissionsByModule(
            this.flatPermissions.filter((permission) => this.isModuleActionPermission(permission)),
            (permission) => this.wrapActionControl(permission),
            (a, b) => (ACTION_ORDER[a.resourceAlias] ?? 99) - (ACTION_ORDER[b.resourceAlias] ?? 99)
        );
    }

    /**
     * All field-mode permissions grouped as one row per module, each annotated
     * with its scope ('system' | 'user' | 'project').
     *
     * @returns {Array<{name: string, label: string, scope: string, controls: Array}>}
     */
    get fieldPermissionModules() {
        void this.fieldAccessRevision;
        void this.args.revision;

        return this.groupPermissionsByModule(
            this.flatPermissions.filter((permission) => this.isFieldModePermission(permission)),
            (permission) => {
                let parts = (permission.resourceName || '').split('.');
                let moduleName = parts[0];
                let field = parts.slice(1).join('.');
                return {
                    field,
                    moduleName,
                    displayLabel: this.resolveFieldLabel(moduleName, field),
                    accessMode: this.resolveAccessMode(permission.allowed),
                    accessOption: this.fieldAccessOptions.find(
                        (option) => option.value === this.resolveAccessMode(permission.allowed)
                    ),
                    permission,
                    resourceName: permission.resourceName,
                    resourceAlias: permission.resourceAlias
                };
            },
            (a, b) => a.field.localeCompare(b.field)
        );
    }

    /**
     * Permission module rows for a given scope and tab type.
     * Used from the template via `(call (fn this.getPermissionModules scope type))`.
     *
     * @method getPermissionModules
     * @param {string} scope 'system' | 'user' | 'project'
     * @param {string} type 'actions' | 'fields'
     * @returns {Array}
     */
    @action getPermissionModules(scope, type = 'actions') {
        let modules = type === 'fields'
            ? this.fieldPermissionModules
            : this.actionPermissionModules;

        return modules.filter((moduleGroup) => moduleGroup.scope === scope);
    }

    /**
     * Flatten module-grouped permissions from the controller.
     *
     * @returns {Array}
     */
    get flatPermissions() {
        let byModule = this.args.permissionsByModule || {};
        let permissions = [];

        Object.keys(byModule).forEach((moduleName) => {
            (byModule[moduleName] || []).forEach((permission) => {
                permissions.push(permission);
            });
        });

        return permissions;
    }

    /**
     * Options for the field access mode select.
     *
     * @returns {Array<{label: string, value: string}>}
     */
    get fieldAccessOptions() {
        return [
            {
                label: this.intl.t('views.app.role.tabs.permission.options.none'),
                value: FIELD_ACCESS_NONE
            },
            {
                label: this.intl.t('views.app.role.tabs.permission.options.readOnly'),
                value: FIELD_ACCESS_READ
            },
            {
                label: this.intl.t('views.app.role.tabs.permission.options.writeRead'),
                value: FIELD_ACCESS_WRITE
            }
        ];
    }

    /**
     * Group permissions into module rows with localized headings.
     *
     * @param {Array} permissions
     * @param {Function} mapControl
     * @param {Function} sortControls
     * @returns {Array<{name: string, label: string, controls: Array}>}
     */
    groupPermissionsByModule(permissions, mapControl, sortControls) {
        let byModule = {};

        permissions.forEach((permission) => {
            let moduleName = permission.moduleName || (permission.resourceName || '').split('.')[0];
            if (!moduleName) {
                return;
            }
            if (!byModule[moduleName]) {
                byModule[moduleName] = [];
            }
            byModule[moduleName].push(mapControl(permission));
        });

        return Object.keys(byModule)
            .sort((a, b) => a.localeCompare(b))
            .map((moduleName) => ({
                name: moduleName,
                label: this.resolveModuleLabel(moduleName),
                scope: getModuleScope(moduleName),
                controls: byModule[moduleName].sort(sortControls)
            }));
    }

    /**
     * @param {Object} permission
     * @returns {boolean}
     */
    isModuleActionPermission(permission) {
        let parts = (permission.resourceName || '').split('.');
        return parts.length === 2 && MODULE_ACTIONS.includes(parts[1]);
    }

    /**
     * @param {Object} permission
     * @returns {boolean}
     */
    isFieldModePermission(permission) {
        let parts = (permission.resourceName || '').split('.');
        return parts.length === 2 && !MODULE_ACTIONS.includes(parts[1]);
    }

    /**
     * Map stored/API allowed to a select value. Unset follows the resolution mode:
     * Write + Read when permissive, None when restrictive.
     *
     * @param {*} allowed
     * @returns {string}
     */
    resolveAccessMode(allowed) {
        return effectiveFieldMode(allowed, this.resolutionMode);
    }

    /**
     * Wrap an action permission for an inline module-row control.
     *
     * @param {Object} permission
     * @returns {{permission: Object, displayLabel: string, resourceName: string, moduleName: string, resourceAlias: string}}
     */
    wrapActionControl(permission) {
        return {
            permission,
            displayLabel: this.resolveActionControlLabel(permission.resourceAlias),
            resourceName: permission.resourceName,
            moduleName: permission.moduleName,
            resourceAlias: permission.resourceAlias
        };
    }

    /**
     * Short control label for module action columns (Get / Create / …).
     *
     * @param {string} action
     * @returns {string}
     */
    resolveActionControlLabel(action) {
        let key = `views.app.role.tabs.permission.actionLabels.${action}`;
        try {
            if (typeof this.intl.exists !== 'function' || this.intl.exists(key)) {
                return this.intl.t(key);
            }
        } catch (e) {
            // fall through
        }
        return action;
    }

    /**
     * Localized module heading for a permission group.
     *
     * @param {string} moduleName
     * @returns {string}
     */
    resolveModuleLabel(moduleName) {
        let moduleKey = `views.app.role.tabs.permission.modules.${moduleName}`;
        try {
            if (typeof this.intl.exists !== 'function' || this.intl.exists(moduleKey)) {
                return this.intl.t(moduleKey);
            }
        } catch (e) {
            // fall through
        }
        return moduleName;
    }

    /**
     * Label for a field permission control within a module row.
     *
     * @param {string} moduleName
     * @param {string} field
     * @returns {string}
     */
    resolveFieldLabel(moduleName, field) {
        let translationModule = FIELD_LABEL_MODULE_ALIASES[moduleName] || moduleName;
        let candidates = [
            `views.app.${translationModule}.fields.${field}`,
            `views.app.role.tabs.permission.labels.${moduleName}.${field}`
        ];

        for (let i = 0; i < candidates.length; i++) {
            let key = candidates[i];
            if (typeof this.intl.exists === 'function' && !this.intl.exists(key)) {
                continue;
            }
            try {
                return this.intl.t(key);
            } catch (e) {
                // try next candidate
            }
        }

        return field;
    }

    /**
     * Gaia's message for a refused permission, shown on its control's message line.
     *
     * @method messageFor
     * @param {Object} messages The messages by resource name (passed so the template re-reads them when they change)
     * @param {String} resourceName
     * @return {String|undefined}
     */
    messageFor(messages, resourceName) {
        return messages?.[resourceName];
    }

    /**
     * Apply a field access mode onto the single field-mode permission row.
     *
     * @method setFieldAccessMode
     * @param {Object} control field control entry
     * @param {{label: string, value: string}} option the option chosen in the select
     */
    @action setFieldAccessMode(control, option) {
        let mode = option?.value;
        if (![FIELD_ACCESS_NONE, FIELD_ACCESS_READ, FIELD_ACCESS_WRITE].includes(mode)) {
            return;
        }

        let permission = control.permission;
        if (!permission) {
            return;
        }

        permission.allowed = mode;
        this.fieldAccessRevision = this.fieldAccessRevision + 1;
    }

    /**
     * Sets every action of the open Actions tab: the widest option, or None. Allow all skips the
     * System scope so admin rights are never granted in one click. Only changed values turn dirty.
     *
     * @method setAllActions
     * @param {boolean} allow true for Allow all, false for Deny all
     */
    @action setAllActions(allow) {
        this.actionPermissionModules
            .filter((moduleGroup) => !(allow && moduleGroup.scope === 'system'))
            .forEach((moduleGroup) => moduleGroup.controls.forEach(({ permission }) => {
                let target = allow
                    ? widestPermissionValue(permission.resourceName, this.settings.get('aclSettings'))
                    : '0';
                if (target !== undefined
                    && effectiveActionValue(permission.allowed, this.resolutionMode) !== target) {
                    permission.allowed = target;
                }
            }));
    }

    /**
     * Sets every field of the open Fields tab to Read & write or None, through setFieldAccessMode.
     * Allow all skips the System scope. Only changed values turn dirty.
     *
     * @method setAllFields
     * @param {boolean} allow true for Allow all, false for Deny all
     */
    @action setAllFields(allow) {
        let mode = allow ? FIELD_ACCESS_WRITE : FIELD_ACCESS_NONE;
        this.fieldPermissionModules
            .filter((moduleGroup) => !(allow && moduleGroup.scope === 'system'))
            .forEach((moduleGroup) => moduleGroup.controls
                .filter((control) => control.accessMode !== mode)
                .forEach((control) => this.setFieldAccessMode(control, { value: mode })));
    }

    /**
     * Allow all / Deny all for the open tab.
     *
     * @method setAllOnActiveTab
     * @param {boolean} allow
     */
    @action setAllOnActiveTab(allow) {
        if (this.activeTab === 'fields') {
            this.setAllFields(allow);
        } else {
            this.setAllActions(allow);
        }
    }
}
