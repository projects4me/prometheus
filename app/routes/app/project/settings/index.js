/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppRoute from 'prometheus/routes/app';

/**
 * Redirects `/app/project/:shortcode/settings` to the first allowed project settings section.
 *
 * @class AppProjectSettingsIndexRoute
 * @namespace Prometheus.Routes
 * @module App.Project.Settings
 * @extends AppRoute
 */
export default class AppProjectSettingsIndexRoute extends AppRoute {

    /**
     * @method redirect
     * @public
     */
    redirect() {
        if (!this.controllerFor('app.loading-assets').get('dataLoaded')) {
            return;
        }
        let groups = this.modelFor('app.project.settings')?.groups ?? [];
        let firstRoute = groups[0]?.items?.[0]?.route;
        this.router.replaceWith(firstRoute ?? 'app.access-denied');
    }
}
