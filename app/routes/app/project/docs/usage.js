/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import UrlState from 'prometheus/utils/state/url-state';
import { URL_PARAMS } from 'prometheus/controllers/app/project/docs/usage';

/**
 * The AI usage page of the Docs module. The filters are query params that never refresh the route; the
 * controller loads the totals.
 *
 * @class Usage
 * @namespace Prometheus.Routes
 * @module App.Project.Docs
 * @extends App
 */
export default class AppProjectDocsUsageRoute extends App {
    /**
     * The requested module
     *
     * @property module
     * @type String
     * @default doc
     */
    module = 'doc';

    queryParams = UrlState.queryParamsConfig(URL_PARAMS);

    /**
     * Starts the load of the totals
     *
     * @method setupController
     * @param {Controller} controller
     * @protected
     */
    setupController(controller) {
        controller.reload();
    }

    /**
     * Drops the filters and the totals when the page is left
     *
     * @method resetController
     * @param {Controller} controller
     * @protected
     */
    resetController(controller) {
        UrlState.resetController(controller);
        controller.resetPage();
    }
}
