/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';
import { hash, hashSettled } from 'rsvp';
import UrlState from 'prometheus/utils/state/url-state';
import { BROWSER_PARAMS, browserValues } from 'prometheus/utils/user/browser-defaults';

/**
 * The users route, it loads the first page of the user browser when the index or a user is opened; later pages, sorts
 * and searches reload only the list through the controller's UrlState and ListLoader. The create and management
 * pages below it do not use the browser and load nothing.
 *
 * @class AppUserRoute
 * @namespace Prometheus.Routes
 * @module App.User
 * @extends App
 */
export default class AppUserRoute extends App {
    /**
     * The ezSearch schema builder.
     *
     * @property querySchema
     * @type Ember.Service
     * @public
     */
    @service('query-schema') querySchema;

    /**
     * The saved searches service.
     *
     * @property savedSearch
     * @type Ember.Service
     * @public
     */
    @service('saved-search') savedSearch;

    /**
     * No query param refreshes the route: the controller reloads only the list when one changes the list request.
     *
     * @property queryParams
     * @type Object
     */
    queryParams = {
        ...UrlState.queryParamsConfig(BROWSER_PARAMS),
        searchId: { refreshModel: false }
    };

    /**
     * Loads the first page of the users for the query params, with the controller's request
     *
     * @method model
     * @param {Object} params The query params
     * @param {Transition} transition
     * @returns {Promise<Object>|null} The params and the first page (`{ records }` or `{ error }`); null for the
     * pages that are not part of the browser
     * @protected
     */
    model(params, transition) {
        if (!this.isBrowserTarget(transition)) {
            return null;
        }
        let controller = this.controllerFor('app.user');
        let values = browserValues(params);
        return hash({ values, firstPage: this.loadFirstPage(controller, values) });
    }

    /**
     * Whether the transition goes to the user browser (the index or a user page)
     *
     * @method isBrowserTarget
     * @param {Transition} transition
     * @returns {Boolean}
     * @protected
     */
    isBrowserTarget(transition) {
        let target = transition?.to?.name ?? '';
        return target === 'app.user.index' || target === 'app.user.page';
    }

    /**
     * Loads the ezSearch schema and the saved searches of the users once per visit; a failure only drops the search
     *
     * @method afterModel
     * @param {Object} model
     * @returns {Promise}
     * @protected
     */
    async afterModel(model) {
        if (!model || this.searchData) {
            return;
        }
        let results = await hashSettled({
            schema: this.querySchema.load('User'),
            savedsearches: this.savedSearch.load('user')
        });
        if (results.schema.state === 'rejected') {
            this.errorManager.handleError(results.schema.reason, { moduleName: 'user' });
        }
        this.searchData = {
            schema: results.schema.state === 'fulfilled' ? results.schema.value : null,
            savedsearches: results.savedsearches.state === 'fulfilled' ? results.savedsearches.value : []
        };
    }

    /**
     * Queries the first page of the users with the controller's list request; a failure is handed to the controller,
     * whose list shows the error and a retry instead of the whole page failing
     *
     * @method loadFirstPage
     * @param {Controller} controller
     * @param {Object} values The browser params
     * @returns {Promise<Object>} `{ records }` or `{ error }`
     * @public
     */
    async loadFirstPage(controller, values) {
        try {
            return { records: await this.store.query('user', controller.userList.request(values)) };
        } catch (error) {
            return { error };
        }
    }

    /**
     * Loads the browser when a browser page is reached from the create or management page, or after a direct visit to
     * one of them: Ember runs `model` of this route only when it is entered, so the children call this first
     *
     * @method ensureBrowser
     * @returns {Promise}
     * @public
     */
    async ensureBrowser() {
        let controller = this.controllerFor('app.user');
        if (controller.userList.params) {
            return;
        }
        let values = browserValues(controller);
        let model = { values, firstPage: await this.loadFirstPage(controller, values) };
        await this.afterModel(model);
        this.setupController(controller, model);
    }

    /**
     * Hands the search data and the first page to the controller
     *
     * @method setupController
     * @param {Prometheus.Controllers.App.User} controller
     * @param {Object} model The params and the first page
     * @protected
     */
    setupController(controller, model) {
        if (!model) {
            return;
        }
        controller.querySchema = this.searchData?.schema ?? null;
        controller.savedsearches = this.searchData?.savedsearches ?? [];
        controller.newSavedsearch = controller.newSavedsearch || this.store.createRecord('savedsearch');
        controller.showFirstPage(model.values, model.firstPage);
    }

    /**
     * Puts the browser back to its defaults when the users area is left
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     * @protected
     */
    resetController(controller, isExiting) {
        controller.resetBrowser();
        if (isExiting) {
            this.searchData = null;
        }
    }
}
