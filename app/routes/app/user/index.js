/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { getOwner } from '@ember/owner';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * The users index, shown while no user is open: it opens the first listed user in place of itself, so Back does not
 * return to it, and otherwise tells that no user matches
 *
 * @class AppUserIndexRoute
 * @namespace Prometheus.Routes
 * @module App.User
 * @extends App
 */
export default class AppUserIndexRoute extends App {
    /**
     * Loads the browser when it was not loaded yet (after a visit to the create or management page)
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
     * Opens the first listed user: from the browser's list once it has loaded one, otherwise from the first page the
     * users route loaded on this visit. While the list loads, the browser opens it when the load completes.
     *
     * @method redirect
     * @protected
     */
    redirect() {
        let browser = this.controllerFor('app.user');
        let first;
        if (browser.userList.params) {
            first = browser.isListLoading ? null : browser.users[0];
        } else {
            let records = this.modelFor('app.user')?.firstPage?.records;
            first = records ? toArray(records)[0] : null;
        }
        if (first) {
            this.router.replaceWith('app.user.page', first.id);
        }
    }

    /**
     * Clears the open user in the browser
     *
     * @method setupController
     * @protected
     */
    setupController() {
        this.controllerFor('app.user').selectedUserId = null;
    }
}
