/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { computed } from '@ember/object';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * Template action → catalog action. `read` is the UI/permission verb;
 * the backend stores it as `get`.
 */
const ACTION_MAP = {
    read: 'get',
    get: 'get',
    create: 'create',
    update: 'update',
    delete: 'delete'
};

/**
 * ACL service: action-based checks against the current user's permissions.
 *
 * @class AclService
 * @namespace Prometheus.Services
 * @extends Ember.service
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AclService extends Service {
    /**
     * The current user of the application
     *
     * @property currentUser
     * @type Ember.Service
     * @for AclService
     * @public
     */
    @service currentUser;

    /**
     * Map of Ember route names to {module}.{action} ACL contexts.
     * Uses `read` for read-only routes; normalizeContext maps it to `get`
     * before matching the backend catalog identity.
     *
     * @property routeMaps
     * @type array
     * @public
     */
    routeMaps = [
        { name: 'app.index', map: null },
        { name: 'app.projects.index', map: 'project.read' },
        { name: 'app.projects.create', map: 'project.create' },
        { name: 'app.projects.edit', map: 'project.update' },
        { name: 'app.workspace', map: 'workspace.read' },
        { name: 'app.workspace.index', map: 'workspace.read' },
        { name: 'app.workspace.runs', map: 'workspace.update' },
        { name: 'app.workspace.connection', map: 'integrationconnection.read' },
        { name: 'app.workspace.connection.index', map: 'integrationconnection.read' },
        { name: 'app.workspace.connection.deliveries', map: 'integrationdelivery.read' },
        { name: 'app.workspace.connection.inbox', map: 'integrationinbox.read' },
        { name: 'app.workspaces.edit', map: 'workspace.update' },
        { name: 'app.workspace.settings', map: 'workspace.update' },
        { name: 'app.workspace.settings.index', map: 'workspace.update' },
        { name: 'app.workspace.settings.projects', map: 'workspace.update' },
        { name: 'app.workspace.settings.environment', map: 'workspace.update' },
        { name: 'app.workspace.settings.agents', map: 'workspace.update' },
        { name: 'app.workspace.settings.integrations', map: 'workspace.update' },
        { name: 'app.workspace.settings.delete', map: 'workspace.update' },
        { name: 'app.project.index', map: 'project.read' },
        { name: 'app.project.docs', map: 'doc.read' },
        { name: 'app.project.docs.index', map: 'doc.read' },
        { name: 'app.project.docs.usage', map: 'doc.read' },
        { name: 'app.project.docs.doc', map: 'doc.read' },
        { name: 'app.project.wiki.index', map: 'wiki.read' },
        { name: 'app.project.wiki.create', map: 'wiki.create' },
        { name: 'app.project.wiki.page', map: 'wiki.read' },
        { name: 'app.project.wiki.edit', map: 'wiki.update' },
        { name: 'app.project.conversation', map: 'conversationroom.read' },
        { name: 'app.project.conversation.index', map: 'conversationroom.read' },
        { name: 'app.project.conversation.page', map: 'conversationroom.read' },
        { name: 'app.project.people', map: 'chatroom.read' },
        { name: 'app.project.people.index', map: 'chatroom.read' },
        { name: 'app.project.people.thread', map: 'chatroom.read' },
        { name: 'app.project.people.new', map: 'chatroom.read' },
        { name: 'app.project.board', map: 'issue.read' },
        { name: 'app.project.calendar', map: 'issue.read' },
        { name: 'app.project.issue.index', map: 'issue.read' },
        { name: 'app.project.issue.create', map: 'issue.create' },
        { name: 'app.project.issue.page', map: 'issue.read' },
        { name: 'app.project.issue.edit', map: 'issue.update' },
        { name: 'app.project.idea', map: 'idea.read' },
        { name: 'app.project.idea.index', map: 'idea.read' },
        { name: 'app.project.idea.create', map: 'idea.create' },
        { name: 'app.project.idea.page', map: 'idea.read' },
        { name: 'app.project.settings', map: 'projectai.read' },
        { name: 'app.project.settings.index', map: 'projectai.read' },
        { name: 'app.project.settings.ai', map: 'projectai.read' },
        { name: 'app.user', map: 'user.read' },
        { name: 'app.user.page', map: 'user.read' },
        { name: 'app.user.create', map: 'user.create' },
        { name: 'app.user.index', map: 'user.read' },
        { name: 'app.workspaces.index', map: 'workspace.read' },
        { name: 'app.agent.index', map: 'agent.read' },
        { name: 'app.agent.create', map: 'agent.create' },
        { name: 'app.agent.tools', map: 'agent.read' },
        { name: 'app.agent.skills', map: 'agent.read' },
        { name: 'app.agent.page', map: 'agent.read' },
        { name: 'app.agent.edit', map: 'agent.update' },
        { name: 'app.admin.index', map: 'user.read' },
        { name: 'app.admin.create', map: 'user.create' },
        { name: 'app.admin.page', map: 'user.read' },
        { name: 'app.admin.edit', map: 'user.update' },
        { name: 'app.role.index', map: 'role.read' },
        { name: 'app.role.page', map: 'role.read' },
        { name: 'app.settings', map: 'setting.read' },
        { name: 'app.settings.index', map: 'setting.read' },
        { name: 'app.settings.users', map: 'user.read' },
        { name: 'app.settings.issue-types', map: 'setting.read' },
        { name: 'app.settings.issue-statuses', map: 'setting.read' },
        { name: 'app.settings.email', map: 'setting.read' },
        { name: 'app.settings.limits', map: 'setting.read' },
        { name: 'app.settings.services', map: 'serviceclient.read' },
        { name: 'app.developer', map: 'setting.read' },
        { name: 'app.developer.index', map: 'setting.read' },
        { name: 'app.developer.components', map: 'setting.read' },
        { name: 'app.developer.component', map: 'setting.read' },
        { name: 'app.workflow', map: 'workflow.read' },
        { name: 'app.workflow.index', map: 'workflow.read' },
        { name: 'app.workflow.create', map: 'workflow.create' },
        { name: 'app.workflow.page', map: 'workflow.read' },
        { name: 'app.workflow.runs', map: 'workflow.read' },
        { name: 'app.workflow.run', map: 'workflow.read' }
    ];

    /**
     * Routes that skip ACL checks.
     *
     * @property explicitRoutes
     * @type array
     * @public
     */
    explicitRoutes = [
        'signin.index'
    ];

    /**
     * Current user's ACL permissions (entity = resourceName + allowed).
     *
     * @method aclPermissions
     * @returns {Array}
     */
    @computed('currentUser.user', 'currentUser.user.aclPermissions.[]')
    get aclPermissions() {
        let user = this.currentUser.user;
        if (!user || !user.aclPermissions) {
            return [];
        }
        return toArray(user.aclPermissions);
    }

    /**
     * Normalize an ACL context to catalog identity.
     * Supports `{module}.{action}` and `{module}.{field}.{action}`.
     * Templates use `read`; this maps it to `get` to match the backend catalog.
     *
     * @param {string} context
     * @returns {string|null}
     */
    normalizeContext(context) {
        if (context === undefined || context === null || context === '') {
            return null;
        }

        let parts = String(context).split('.');
        if (parts.length < 2) {
            return null;
        }

        let action = parts[parts.length - 1];
        let catalogAction = ACTION_MAP[action.toLowerCase()];
        if (!catalogAction) {
            return null;
        }

        if (parts.length === 2) {
            return `${parts[0].toLowerCase()}.${catalogAction}`;
        }

        // module.field.action (field may theoretically contain dots — join middle)
        let module = parts[0].toLowerCase();
        let field = parts.slice(1, -1).join('.');
        if (!field) {
            return null;
        }

        return `${module}.${field}.${catalogAction}`;
    }

    /**
     * Check access for an Ember route name.
     *
     * @param {string} routeName
     * @returns {boolean}
     */
    hasRouteAccess(routeName) {
        if (this.explicitRoutes.includes(routeName)) {
            return true;
        }

        let route = this.routeMaps.find(f => f.name === routeName);
        if (!route) {
            return true;
        }

        if (route.map === null) {
            return this.aclPermissions.some(permission => {
                let entity = permission.get ? permission.get('entity') : permission.entity;
                let allowed = permission.get ? permission.get('allowed') : permission.allowed;
                return typeof entity === 'string'
                    && entity.endsWith('.get')
                    && entity.split('.').length === 2
                    && (allowed === 1 || allowed === '1' || allowed === 2 || allowed === '2' || allowed === true);
            });
        }
        return this.checkAccess(route.map);
    }

    /**
     * Check access for `{module}.{action}` or `{module}.{field}.{action}`.
     * Field contexts require the matching module action first.
     * Missing or empty context, and resources with no ACL entry, are allowed.
     * When a permission exists for the resource, access follows its `allowed` flag.
     *
     * @param {string} context
     * @returns {boolean}
     */
    checkAccess(context) {
        if (context === undefined || context === null || context === '') {
            return true;
        }

        let resourceName = this.normalizeContext(context);
        if (!resourceName) {
            return true;
        }

        let parts = resourceName.split('.');
        if (parts.length === 3) {
            let moduleAction = `${parts[0]}.${parts[2]}`;
            if (!this._isResourceAllowed(moduleAction)) {
                return false;
            }
        }

        return this._isResourceAllowed(resourceName);
    }

    /**
     * Convenience helper for field ACL checks.
     *
     * @param {string} module
     * @param {string} field
     * @param {string} action read|get|create|update
     * @returns {boolean}
     */
    canField(module, field, action) {
        return this.checkAccess(`${module}.${field}.${action}`);
    }

    /**
     * Resolve allow/deny for a catalog resource name against aclPermissions.
     * Missing entry → allow (matches backend permissive default).
     *
     * @param {string} resourceName
     * @returns {boolean}
     * @private
     */
    _isResourceAllowed(resourceName) {
        let permission = this.aclPermissions.find(p => {
            let entity = p.get ? p.get('entity') : p.entity;
            return entity === resourceName;
        });

        if (!permission) {
            return true;
        }

        let allowed = permission.get ? permission.get('allowed') : permission.allowed;
        // 1 = allow/all, 2 = members (scoped resources such as project.get)
        return allowed === 1
            || allowed === '1'
            || allowed === 2
            || allowed === '2'
            || allowed === true;
    }
}
