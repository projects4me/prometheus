/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from "prometheus/routes/app";

/**
 * The old user management table: the users browser replaced it, so the page redirects there.
 *
 * @class AppUserManagementRoute
 * @namespace Prometheus.Routes
 * @module App.User
 * @extends AppRoute
 */
export default class AppUserManagementRoute extends App {
    /**
     * Sends the old link to the users browser.
     *
     * @method redirect
     * @protected
     */
    redirect() {
        this.router.replaceWith('app.user');
    }
}
