/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';

/**
 * The people threads with no thread open: the pane says to find someone to talk to
 *
 * @class Index
 * @namespace Prometheus.Routes
 * @module App.Project.People
 * @extends App
 */
export default class AppProjectPeopleIndexRoute extends App {
    /**
     * The route has no controller of its own to set up; the people layout controller holds the list
     *
     * @method setupController
     * @private
     */
    setupController() {}
}
