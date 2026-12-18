/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppRoute from 'prometheus/routes/app';

/**
 * The AI section of Project Settings: loads the project's `Projectai` row and workspace agents
 * through its controller so loading and retry states render inside the section card.
 *
 * @class AppProjectSettingsAiRoute
 * @namespace Prometheus.Routes
 * @module App.Project.Settings
 * @extends AppRoute
 */
export default class AppProjectSettingsAiRoute extends AppRoute {

    /**
     * Denies access when the user lacks `projectai.read`.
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
     * Starts loading the project's AI settings and workspace agents on the controller.
     *
     * @method setupController
     * @param {Controller} controller
     * @protected
     */
    setupController(controller) {
        let project = this.trackedProject.getProject();
        controller.loadForProject(project);
    }

    /**
     * Resets the controller when leaving the page or switching projects.
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     * @protected
     */
    resetController(controller, isExiting) {
        if (isExiting) {
            controller.resetPage();
        }
    }
}
