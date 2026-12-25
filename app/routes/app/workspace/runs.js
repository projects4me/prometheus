/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import UrlState from 'prometheus/utils/state/url-state';
import { objectAt } from 'prometheus/utils/array/object-at';
import { setWorkspaceBreadcrumb } from 'prometheus/utils/workspace/breadcrumb';
import { SEARCH_PARAMS } from 'prometheus/controllers/app/workspace/runs';
import { service } from '@ember/service';

/**
 * The Stuck runs tab of a workspace: loads the workspace, the page list is the controller's business.
 *
 * @class Runs
 * @namespace Prometheus.Routes.Workspace
 * @module App.Workspace
 * @extends App
 */
export default class WorkspaceRunsRoute extends App {
    @service trackedProject;

    queryParams = UrlState.queryParamsConfig(SEARCH_PARAMS);

    /**
     * Loads the workspace by its short code. Resolves to `{ notFound: true }` when there is none and to
     * `{ failed: true }` when the query fails.
     *
     * @method model
     * @return {Object}
     * @protected
     */
    async model() {
        let shortCode = this.paramsFor('app.workspace').shortcode;
        try {
            let workspaces = await this.store.query('workspace', {
                query: `((Workspace.shortCode : ${shortCode}))`,
                rels: 'manager',
                limit: 1
            });
            let workspace = objectAt(workspaces, 0);
            if (!workspace) {
                return { notFound: true };
            }
            setWorkspaceBreadcrumb(this.breadcrumb, this.trackedProject, workspace);
            return { workspace };
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'workspace' });
            return { failed: true };
        }
    }

    /**
     * Hands the model to the controller and starts the list
     *
     * @method setupController
     * @param {Prometheus.Controllers.App} controller
     * @param {Object} model
     * @protected
     */
    setupController(controller, model) {
        super.setupController(controller, model);
        controller.set('model', model);
        controller.start();
    }

    /**
     * @method resetController
     * @param {Prometheus.Controllers.App} controller
     * @protected
     */
    resetController(controller) {
        super.resetController?.(...arguments);
        controller.stop();
        UrlState.resetController(controller);
    }
}
