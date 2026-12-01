/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import UrlState from 'prometheus/utils/state/url-state';
import { CALENDAR_PARAMS } from 'prometheus/utils/calendar/url-params';

/**
 * The project calendar. The view, date and search live in the URL without refreshing the route; the
 * controller loads the issues and milestones of the visible range and reloads them when it changes.
 *
 * @class Calendar
 * @namespace Prometheus.Routes
 * @module App.Project
 * @extends AppRoute
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class CalendarRoute extends App {
    /**
     * The view, date and search params; changing them does not refresh the route.
     *
     * @property queryParams
     * @type Object
     */
    queryParams = UrlState.queryParamsConfig(CALENDAR_PARAMS);

    /**
     * Loads the visible range of the project.
     *
     * @method setupController
     * @param {Prometheus.Controllers.AppProjectCalendarController} controller
     * @param {*} model
     * @private
     */
    setupController(controller, model) {
        super.setupController(controller, model);
        controller.load();
    }

    /**
     * Leaving the route (or switching project) puts the params back to their defaults and drops the loaded
     * range, so the next visit starts clean.
     *
     * @method resetController
     * @param {Prometheus.Controllers.AppProjectCalendarController} controller
     * @param {Boolean} isExiting
     * @param {Transition} transition
     * @private
     */
    resetController(controller, isExiting, transition) {
        super.resetController(controller, isExiting, transition);
        UrlState.resetController(controller);
        controller.reset();
    }
}
