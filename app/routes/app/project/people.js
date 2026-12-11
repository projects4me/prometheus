/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';
import { toArray } from 'prometheus/utils/chat/people-search';
import UrlState from 'prometheus/utils/state/url-state';
import { SEARCH_PARAMS } from 'prometheus/controllers/app/project/people';

/**
 * The people threads layout route: it loads the first page of the user's direct and group chat rooms of the project;
 * later pages reload only the list through the controller's ListLoader.
 *
 * @class People
 * @namespace Prometheus.Routes
 * @module App.Project
 * @extends App
 */
export default class AppProjectPeopleRoute extends App {
    /**
     * The requested module
     *
     * @property module
     * @type String
     * @public
     */
    module = 'chatroom';

    /**
     * @property trackedProject
     * @type Ember.Service
     * @public
     */
    @service trackedProject;

    queryParams = {
        page: { refreshModel: false },
        ...UrlState.queryParamsConfig(SEARCH_PARAMS)
    };

    /**
     * Loads the first page of the chat rooms with the controller's request; a failure is handed to the controller,
     * whose list shows the error and a retry instead of the whole page failing
     *
     * @method model
     * @param {Object} params The query params
     * @returns {Promise<Object>} `{ values, firstPage }`, the page being `{ records }` or `{ error }`
     */
    async model(params) {
        Logger.debug('AppProjectPeopleRoute::model');
        let controller = this.controllerFor('app.project.people');
        let values = { page: Number(params.page) || 1 };
        try {
            let records = await this.store.query('chatroom', controller.peopleList.request(values));
            return { values, firstPage: { records } };
        } catch (error) {
            return { values, firstPage: { error } };
        }
    }

    /**
     * @method setupController
     * @param {Controller} controller
     * @param {Object} model
     * @private
     */
    setupController(controller, model) {
        controller.members = toArray(this.controllerFor('app.project').members);
        controller.showFirstPage(model?.values, model?.firstPage);
        controller.startLive();
    }

    /**
     * @method resetController
     * @param {Controller} controller
     * @private
     */
    resetController(controller) {
        controller.stopLive();
        controller.peopleList.reset();
        UrlState.resetController(controller);
        controller.resetSearch();
    }
}
