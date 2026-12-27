/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import UrlState from 'prometheus/utils/state/url-state';
import { SEARCH_PARAMS } from 'prometheus/controllers/app/workspace/settings/integrations';

/**
 * The Integrations tab of the workspace Settings: the workspace comes from the Settings route, the list and the
 * connector catalog are the controller's business.
 *
 * @class Integrations
 * @namespace Prometheus.Routes.Workspace.Settings
 * @module App.Workspace
 * @extends App
 */
export default class WorkspaceSettingsIntegrationsRoute extends App {
    queryParams = UrlState.queryParamsConfig(SEARCH_PARAMS);

    /**
     * @method model
     * @return {Object} the Settings model, `{ workspace }` or its not found and failed flags
     * @protected
     */
    model() {
        return this.modelFor('app.workspace.settings');
    }

    /**
     * Hands the model to the controller and starts the list
     *
     * @method setupController
     * @param {Prometheus.Controllers.App} controller
     * @param {Object} model
     * @protected
     */
    setupController(controller, model) {
        super.setupController(controller, model);
        controller.set('model', model);
        controller.start();
    }

    /**
     * @method resetController
     * @param {Prometheus.Controllers.App} controller
     * @protected
     */
    resetController(controller) {
        super.resetController?.(...arguments);
        controller.stop();
        UrlState.resetController(controller);
    }
}
