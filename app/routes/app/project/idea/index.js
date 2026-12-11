/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import App from 'prometheus/routes/app';
import { browserQueryParams } from 'prometheus/utils/idea/browser-defaults';

/**
 * The route shown when no idea is selected
 *
 * @class Index
 * @namespace Prometheus.Routes
 * @module App.Project.Idea
 * @extends App
 */
export default class AppProjectIdeaIndexRoute extends App {
    /**
     * Tells the phone from the desktop: up to 860px the split view shows one pane, and the index shows the list, not
     * the new idea form
     *
     * @property viewport
     * @type Prometheus.Services.ViewportService
     * @public
     */
    @service viewport;

    /**
     * Clears the selection in the idea browser
     *
     * @method setupController
     * @private
     */
    setupController() {
        this.controllerFor('app.project.idea').selectedIdeaId = null;
        this.controllerFor('app.project.idea').phonePane = 'list';
    }

    /**
     * Opens the new idea page beside the list for the users who can start an idea; phones, tablets and the others keep the list
     *
     * @method redirect
     * @private
     */
    redirect() {
        if (!this.viewport.isTablet && this.acl.checkAccess('idea.create')) {
            let queryParams = browserQueryParams(this.paramsFor('app.project.idea'));
            this.router.transitionTo(this.router.urlFor('app.project.idea.create', this.paramsFor('app.project').shortcode, { queryParams }));
        }
    }
}
