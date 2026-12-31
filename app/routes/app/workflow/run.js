/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';
import { NotFoundError } from '@ember-data/adapter/error';
import { runReference } from 'prometheus/utils/workflow/run-facts';

/**
 * The page of one run of a workflow: the workflow and the run. A run that belongs to another workflow, or
 * doesn't exist, is a page-level "not found" state.
 *
 * @class Run
 * @namespace Prometheus.Routes
 * @module App.Workflow
 * @extends App
 */
export default class AppWorkflowRunRoute extends App {
    /**
     * @property intl
     * @type Ember.Service
     * @private
     */
    @service intl;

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
     * Loads the workflow and the run; { workflow, run, issue, state } where state is 'ok', 'notFound' or 'error'
     *
     * @method model
     * @param {Object} params
     * @returns {Promise}
     */
    async model(params) {
        Logger.debug('AppWorkflowRunRoute::model');
        let workflow = null;
        try {
            workflow = await this.store.findRecord('workflow', params.workflow_id, { reload: true });
            let run = await this.store.findRecord('workflowrun', params.run_id, { reload: true });
            if (String(run.workflowId) !== String(params.workflow_id)) {
                return { workflow, run: null, state: 'notFound', workflowId: params.workflow_id };
            }
            let issue = await this.loadIssue(run);
            return { workflow, run, issue, state: 'ok', workflowId: params.workflow_id };
        } catch (error) {
            let status = error?.errors?.[0]?.status;
            let state = error instanceof NotFoundError || ['404', 404].includes(status) || error?.errors?.[0]?.title === 'Not Found' ? 'notFound' : 'error';
            return { workflow, run: null, state, workflowId: params.workflow_id };
        }
    }

    /**
     * The issue the run is about, for its link and subject; null when it can't be read (the page still opens)
     *
     * @method loadIssue
     * @param {Prometheus.Models.Workflowrun} run
     * @returns {Promise}
     * @protected
     */
    async loadIssue(run) {
        if (run.entityType !== 'Issue' || !run.entityId) {
            return null;
        }
        try {
            return await this.store.findRecord('issue', run.entityId);
        } catch {
            return null;
        }
    }

    /**
     * Shows the run: loads its steps, follows it while it is active and names the breadcrumb after it
     *
     * @method setupController
     * @param {Controller} controller
     * @param {Object} model
     * @private
     */
    setupController(controller, model) {
        controller.model = model;
        controller.triggerDataOpen = false;
        controller.runSession.close();
        if (model.run) {
            controller.runSession.selectRun(model.run);
            this.breadcrumb.setTitle(this.routeName, this.intl.t('views.app.workflow.run.title', { ref: runReference(model.run.id) }));
        } else {
            this.breadcrumb.setTitle(this.routeName, this.intl.t('views.app.workflow.run.titleFallback'));
        }
    }

    /**
     * Stops the polling when the user leaves the page
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     */
    resetController(controller, isExiting) {
        super.resetController?.(...arguments);
        if (isExiting) {
            controller.runSession.close();
        }
    }
}
