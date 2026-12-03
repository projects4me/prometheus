/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';

/**
 * The Docs route of a project. It starts the load of the Pages list on the controller; the list shows its own
 * loading and error states, so the route never waits for it.
 *
 * @class Docs
 * @namespace Prometheus.Routes
 * @module App.Project
 * @extends App
 */
export default class AppProjectDocsRoute extends App {
    /**
     * The requested module
     *
     * @property module
     * @type String
     * @default doc
     */
    module = 'doc';

    @service trackedProject;

    /**
     * Starts the load of the docs list (like the idea route, it does not run the base hook, which is for
     * controllers that extend the Prometheus base)
     *
     * @method setupController
     * @param {Controller} controller
     * @protected
     */
    setupController(controller) {
        controller.reload();
        controller.registerHermesIntents(this.trackedProject.getProjectId());
    }

    /**
     * Clears the list and the search when the Docs area is left or the project switches
     *
     * @method resetController
     * @param {Controller} controller
     * @protected
     */
    resetController(controller) {
        controller.resetList();
    }
}
