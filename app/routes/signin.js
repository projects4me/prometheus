/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Route from '@ember/routing/route';
import { service } from '@ember/service';


/**
 * This is the app route, the app route is used
 *
 * @class AppRoute
 * @namespace Prometheus.Routes
 * @extends Ember.Route
 * @uses UnauthenticatedRouteMixin
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class SigninRoute extends Route {

    routeIfAlreadyAuthenticated = 'app';

    /**
     * The session service (services/session.js) that will be used
     * in order to verify whether the used is authenticated
     *
     * @property session
     * @type Object
     * @for SigninRoute
     * @public
     */
    @service session;

    /**
     * The intl library service that is used in order to get the translations.
     *
     * @property intl
     * @type Ember.Service
     * @for SigninRoute
     * @public
     */
    @service intl;

    /**
     * Shows the session-expired toast
     * @property toasts
     * @type Ember.Service
     * @private
     */
    @service toasts;

    beforeModel() {
        this.session.prohibitAuthentication(this.routeIfAlreadyAuthenticated);
        this.notifySessionExpired();
    }
    /**
     * This function notifies the user when their session has expired.
     * 
     * @method notifySessionExpired
     */
    notifySessionExpired() {
        let sessionExpired = localStorage.getItem('sessionExpired');
        let _self = this;
        
        if (sessionExpired) {
            this.toasts.show({
                text: _self.intl.t("views.signin.sessionExpired"),
                kind: 'error',
            });
            localStorage.removeItem('sessionExpired');
        }
    }
}
