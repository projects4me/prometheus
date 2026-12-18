/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppRoute from 'prometheus/routes/app';
import MD from 'prometheus/utils/metadata/metadata';

/**
 * The Project Settings shell route. Guards the area with the route ACL (`projectai.read`)
 * and builds the project settings sub-navigation from Navigation metadata.
 *
 * @class AppProjectSettingsRoute
 * @namespace Prometheus.Routes
 * @module App.Project.Settings
 * @extends AppRoute
 */
export default class AppProjectSettingsRoute extends AppRoute {

    /**
     * Denies access to users without permission once application assets have loaded.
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
     * Returns the current project and the allowed project settings navigation groups.
     *
     * @method model
     * @return {Object}
     * @public
     */
    model() {
        let projectSettingsItems = MD.create().getViewMeta('Navigation', 'projectSettingsItems');
        let groups = Object.entries(projectSettingsItems)
            .map(([key, group]) => ({
                key,
                label: group.label,
                items: Object.entries(group.items)
                    .filter(([, item]) => this.acl.checkAccess(item.aclContext))
                    .map(([name, item]) => ({ name, ...item }))
            }))
            .filter((group) => group.items.length > 0);

        return {
            project: this.trackedProject.getProject(),
            groups
        };
    }

    /**
     * Hands the loaded project and navigation groups to the shell controller.
     *
     * @method setupController
     * @param {Controller} controller
     * @param {Object} model
     * @public
     */
    setupController(controller, model) {
        controller.set('model', model);
    }
}
