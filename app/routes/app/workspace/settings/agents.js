/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import App from 'prometheus/routes/app';

/**
 * The Agents tab of the workspace Settings: one page of this workspace's agents, workflows, tool servers and skills.
 *
 * @class Agents
 * @namespace Prometheus.Routes.Workspace.Settings
 * @module App.Workspace
 * @extends App
 */
export default class WorkspaceSettingsAgentsRoute extends App {
    @service intl;

    /**
     * The number of rows on a page of a box
     *
     * @property pageSize
     * @type Number
     */
    pageSize = 10;

    /**
     * The boxes of the tab: the key of the model, the store model, the Gaia entity and the field the rows are sorted by
     *
     * @property boxes
     * @type Object[]
     */
    boxes = [
        { key: 'agents', modelName: 'agent', entity: 'Agent', sort: 'Agent.name' },
        { key: 'workflows', modelName: 'workflow', entity: 'Workflow', sort: 'Workflow.name' },
        { key: 'toolservers', modelName: 'toolserver', entity: 'Toolserver', sort: 'Toolserver.name' },
        { key: 'skills', modelName: 'skill', entity: 'Skill', sort: 'Skill.name' }
    ];

    queryParams = {
        agentsPage: { refreshModel: true },
        workflowsPage: { refreshModel: true },
        toolserversPage: { refreshModel: true },
        skillsPage: { refreshModel: true }
    };

    /**
     * Loads one page of each box for the workspace of the Settings page.
     *
     * @method model
     * @param {Object} params the query params
     * @return {Object}
     * @protected
     */
    async model(params) {
        let parent = this.modelFor('app.workspace.settings');
        if (!parent.workspace) {
            return parent;
        }
        let results = await Promise.all(this.boxes.map((box) => this.loadBox(parent.workspace, box, params?.[`${box.key}Page`])));
        let model = { workspace: parent.workspace };
        this.boxes.forEach((box, index) => {
            model[box.key] = results[index];
        });
        return model;
    }

    /**
     * Loads one page of a box's records. A failure is returned as the box's own error, so it never empties the other boxes.
     *
     * @method loadBox
     * @param {Workspace} workspace
     * @param {Object} box
     * @param {Number|String} page
     * @return {Object} the rows, whether a next page exists and the error
     * @protected
     */
    async loadBox(workspace, box, page) {
        try {
            let rows = await this.store.query(box.modelName, {
                query: `((${box.entity}.workspaceId : ${workspace.id}))`,
                sort: box.sort,
                order: 'asc',
                page: Math.max(1, Number(page) || 1),
                limit: this.pageSize
            });
            return { rows: rows.slice(), hasNext: Boolean(rows.meta?.links?.next), error: null };
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'workspace' });
            return { rows: [], hasNext: false, error: this.errorMessage(error) };
        }
    }

    /**
     * Returns the reason Gaia gave for a failed request.
     *
     * @method errorMessage
     * @param {Error} error
     * @return {String}
     * @protected
     */
    errorMessage(error) {
        let errors = error?.errors;
        if (typeof errors === 'string' && errors) {
            return errors;
        }
        let details = Array.isArray(errors) ? errors.map((item) => item?.detail).filter(Boolean) : [];
        return details.length ? details.join(' ') : (error?.message || this.intl.t('views.app.workspace.settings.agents.loadError'));
    }

    setupController(controller, model) {
        controller.set('model', model.workspace);
        this.boxes.forEach((box) => {
            controller.set(box.key, model[box.key] || { rows: [], hasNext: false, error: null });
        });
        controller.set('pageSize', this.pageSize);
    }
}
