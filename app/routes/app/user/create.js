/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from "prometheus/routes/app";
import { getOwner } from '@ember/owner';

/**
 * This is the route that will handle the creation of new users.
 *
 * @class AppUserCreateRoute
 * @namespace Prometheus.Routes
 * @module App
 * @extends App
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppUserCreateRoute extends App {

    /**
     * Loads the browser when it was not loaded yet (after a direct visit), as the form opens in its detail pane.
     *
     * @method beforeModel
     * @returns {Promise}
     * @protected
     */
    async beforeModel(transition) {
        await super.beforeModel(transition);
        return getOwner(this).lookup('route:app.user').ensureBrowser();
    }

    /**
     * The model hook. In this hook we're creating a new user model and return that model for use 
     * in user creation form.
     * 
     * @method model
     * @public
     */
    model() {
        let user = this.store.createRecord('user');
        return user;
    }

    /**
     * The setupController hook.
     * 
     * @param {AppUserCreateController} controller 
     * @param {Prometheus.Models.User} model 
     */
    setupController(controller, model) {
        controller.set('model', model);
        // no user is open while the form is
        this.controllerFor('app.user').selectedUserId = null;
    }

    /**
     * This function is triggered on route exit.
     *
     * @method resetController
     * @param {AppUserCreateController} controller The controller object for this route
     * @param {boolean} isExiting Whether the route is exiting
     */
    resetController(controller, isExiting) {
        if (isExiting) {
            if (!controller.model?.id) {
                controller.model.destroyRecord();
            }
            controller.selectedProject = null;
            controller.selectedRole = null;
        }
    }
}
