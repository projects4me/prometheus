/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { inject as controller } from '@ember/controller';

/**
 * The controller of the users index, shown while no user is open: it tells the user when no user matches the search
 *
 * @class AppUserIndexController
 * @namespace Prometheus.Controllers
 * @module App.User
 * @extends Controller
 */
export default class AppUserIndexController extends Controller {
    /**
     * The user browser
     *
     * @property userBrowser
     * @type Prometheus.Controllers.App.User
     * @public
     */
    @controller('app.user') userBrowser;

    /**
     * Whether the loaded list holds no user, so the index shows that nothing matches
     *
     * @property showNoMatch
     * @type Boolean
     * @public
     */
    get showNoMatch() {
        return this.userBrowser.isListLoaded && this.userBrowser.users.length === 0;
    }
}
