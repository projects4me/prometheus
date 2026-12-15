/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppRoute from 'prometheus/routes/app';

/**
 * The route to create an agent. It also loads the workspaces the agent can belong to and the roles it can be given.
 * A `workspace` query param picks the workspace up front (the New button of a workspace's Agents tab).
 *
 * @class AppAgentCreateRoute
 * @namespace Prometheus.Routes
 * @module App.Agent
 * @extends AppRoute
 */
export default class AppAgentCreateRoute extends AppRoute {
    /**
     * Queries the workspaces and roles to choose from; rejects when either query fails.
     *
     * @method queryOptions
     * @return {Promise<Object>}
     */
    async queryOptions() {
        let [roles, workspaces] = await Promise.all([
            this.store.query('role', { limit: -1 }),
            this.store.query('workspace', { limit: -1 })
        ]);
        return {
            roles: this.toOptions(roles),
            workspaces: this.toOptions(workspaces)
        };
    }

    /**
     * The service clients that may serve an agent in place of its workspace's runtime (kinds runtime and ares, RBAC
     * D-080). Empty for a user who may not read service clients, or when the list fails: the field is optional, so
     * the form still works.
     *
     * @method loadRuntimes
     * @return {Promise<Array>}
     */
    async loadRuntimes() {
        if (!this.acl.checkAccess('serviceclient.read')) {
            return [];
        }
        try {
            let clients = await this.store.query('serviceclient', {
                query: '((Serviceclient.kind : runtime) OR (Serviceclient.kind : ares))',
                sort: 'Serviceclient.name',
                order: 'ASC',
                limit: -1
            });
            return clients.slice();
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'serviceclient' });
            return [];
        }
    }

    /**
     * The workspaces and roles to choose from, or empty lists when they fail to load.
     *
     * @method loadOptions
     * @return {Promise<Object>}
     */
    async loadOptions() {
        try {
            return await this.queryOptions();
        } catch (error) {
            this.errorManager.handleError(error, { moduleName: 'agent' });
            return { roles: [], workspaces: [] };
        }
    }

    /**
     * Maps records to select options, sorted by name. Sorted here rather than in the query so the order is
     * case-insensitive.
     *
     * @method toOptions
     * @param {Array} records the roles or workspaces
     * @return {Array<Object>} `{ label, value }` options
     */
    toOptions(records) {
        return records.slice()
            .map((record) => ({ label: record.name, value: record.id }))
            .sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '', undefined, { sensitivity: 'base' }));
    }

    /**
     * The new agent, with the defaults the edit mockup shows, in the workspace of the `workspace` query param.
     *
     * @method model
     * @param {Object} params the route params
     * @return {Prometheus.Models.Agent}
     */
    model(params) {
        return this.store.createRecord('agent', {
            workspaceId: params.workspace || '',
            accountStatus: 'active',
            maxTurns: 80,
            maxRunsPerIssue: 10,
            permissionMode: 'auto',
            modelConfig: { simple: 'sonnet', complex: 'opus', escalation: 'opus' }
        });
    }

    /**
     * @method afterModel
     * @return {Promise}
     */
    async afterModel() {
        let [options, runtimes] = await Promise.all([this.loadOptions(), this.loadRuntimes()]);
        this.options = { ...options, runtimes };
    }

    /**
     * @method setupController
     * @param {Prometheus.Controllers.App.Agent.Create} controller the controller of this route
     * @param {Prometheus.Models.Agent} model the agent
     */
    setupController(controller, model) {
        controller.set('model', model);
        controller.setupForm(this.options, {});
    }

    /**
     * Drops the unsaved agent when the user leaves, and the `workspace` query param, so the next new agent does
     * not start in it.
     *
     * @method resetController
     * @param {Prometheus.Controllers.App.Agent.Create} controller the controller of this route
     * @param {Boolean} isExiting whether the user leaves the route
     */
    resetController(controller, isExiting) {
        if (controller.model?.isNew) {
            controller.model.unloadRecord();
        }
        if (isExiting) {
            controller.workspace = null;
        }
    }
}
