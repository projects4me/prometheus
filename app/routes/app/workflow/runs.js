/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import UrlState from 'prometheus/utils/state/url-state';
import { RUN_LIST_PARAMS } from 'prometheus/utils/workflow/run-list';
import { NotFoundError } from '@ember-data/adapter/error';

/**
 * The runs of one workflow. The route loads the workflow; the controller loads the list, so a filter or a page
 * reloads only the list.
 *
 * @class Runs
 * @namespace Prometheus.Routes
 * @module App.Workflow
 * @extends App
 */
export default class AppWorkflowRunsRoute extends App {
    /**
     * No query param refreshes the route
     *
     * @property queryParams
     * @type Object
     */
    queryParams = UrlState.queryParamsConfig(RUN_LIST_PARAMS);

    /**
     * Sends the user to access denied when their role cannot open the route, once the app data has loaded
     *
     * @method beforeModel
     * @param {Transition} transition
     * @public
     */
    beforeModel(transition) {
        super.beforeModel(transition);

        if (this.controllerFor('app.loading-assets').get('dataLoaded')
            && !this.acl.hasRouteAccess(this.routeName)) {
            this.router.transitionTo('app.access-denied');
        }
    }

    /**
     * Loads the workflow; { workflow, workflowId, state } where state is 'ok', 'notFound' or 'error'
     *
     * @method model
     * @param {Object} params
     * @returns {Promise}
     */
    async model(params) {
        Logger.debug('AppWorkflowRunsRoute::model');
        try {
            let workflow = await this.store.findRecord('workflow', params.workflow_id, { reload: true });
            return { workflow, workflowId: params.workflow_id, state: 'ok' };
        } catch (error) {
            let status = error?.errors?.[0]?.status;
            let notFound = error instanceof NotFoundError || ['404', 404].includes(status);
            return { workflow: null, workflowId: params.workflow_id, state: notFound ? 'notFound' : 'error' };
        }
    }

    /**
     * Shows the workflow and loads its runs
     *
     * @method setupController
     * @param {Controller} controller
     * @param {Object} model
     * @private
     */
    setupController(controller, model) {
        controller.model = model;
        controller.show(model);
    }

    /**
     * Puts the filter back to its defaults when the page is left
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     */
    resetController(controller, isExiting) {
        super.resetController?.(...arguments);
        if (isExiting) {
            UrlState.resetController(controller);
        }
    }
}
