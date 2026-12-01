/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from "prometheus/routes/app";
import MD from "prometheus/utils/metadata/metadata";
import ENV from "../../config/environment";
import { service } from '@ember/service';
import { capitalize} from '@ember/string';

/**
 * The module route, it is loaded when a user tried to navigate to the route :module e.g. acme.projects4.me/app/projects/
 *
 * @class Module
 * @namespace Prometheus.Routes
 * @module App
 * @extends AppRoute
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class ModuleRoute extends App {

    /**
     * The requested module
     *
     * @property module
     * @type String
     * @for Module
     * @private
     */
    module = null;

    /**
     * The data for the current route
     *
     * @property data
     * @type Object
     * @for Module
     * @private
     */
    data = null;

    /**
     * The meta data for the detail view for the requested module
     *
     * @property metaData
     * @type Object
     * @for Module
     * @private
     */
    metaData = null;

    /**
     * The selected items in the list view
     *
     * @property selectedCount
     * @type Integer
     * @for Module
     * @private
     */
    selectedCount = 0;

    /**
     * The internationalization service
     *
     * @property intl
     * @type Service
     * @for Module
     * @private
     */
    @service intl;

    /**
     * Loads the ezSearch schema of the module from its search metadata
     *
     * @property querySchemaService
     * @type Prometheus.Services.QuerySchemaService
     * @for Module
     * @private
     */
    @service('query-schema') querySchemaService;

    /**
     * Rejects URLs whose first segment is not a module with list metadata, so that an unknown /app/<segment> renders
     * the 404 page of app.error instead of an empty module list.
     *
     * @method beforeModel
     * @param {Transition} transition
     * @private
     */
    beforeModel(transition) {
        super.beforeModel(transition);
        // The parent may have redirected (sign-in, loading assets): then there is nothing to reject yet.
        if (transition.isAborted) {
            return;
        }
        let name = capitalize(transition.to.params.module);
        if (!MD.create().getViewMeta(name, 'list')) {
            let error = new Error(`Unknown module ${name}`);
            error.statusCode = '404';
            throw error;
        }
    }

    /**
     * The setup controller function that will be called every time the user visits
     * the module route, this function is responsible for loading the required data
     * for the route
     *
     * @method setupController
     * @param {Prometheus.Controllers.Module} controller the controller object for this route
     * @private
     */
    setupController(controller) {
        // Get the parameters for the current route every time as they might change from one record to another
        let params = this.paramsFor('app.module');

        // Set the data in the current instance of the object, this is required. Unless this is done the route will display the same data every time
        this.module = capitalize(params.module);
        //var metaData = MD.create();
        let intl = this.intl;
        controller.set('intl',intl);
        this.metaData = MD.create().getViewMeta(this.module,'list',intl);
        var options = {
            limit: ENV.app.list.pagelimit
        };
        if (params.page !== undefined && params.page !== '' &&  params.page !== null) {
            options.page = params.page;
        }
        else {
            options.page = 0;
        }

        if (params.query !== undefined && params.query !== '' &&  params.query !== null) {
            options.query = params.query;
        }

        if (params.sort !== undefined && params.sort !== '' &&  params.sort !== null) {
            options.sort = params.sort;
        }

        if (params.order !== undefined && params.order !== '' &&  params.order !== null) {
            options.order = params.order;
        }

        this.data = this.store.query(this.module,options);
        //console.log(this);

        // Set the data in the controller so that any data bound in the view can get re-rendered
        controller.set('model',this.data);
        controller.set('module',this.module);
        controller.set('metaData',this.metaData);

        // The search is shown only when the module declares search metadata
        controller.set('querySchema', null);
        let module = this.module;
        this.querySchemaService.load(module).then((schema) => {
            if (!controller.isDestroying && !controller.isDestroyed && controller.module === module) {
                controller.set('querySchema', schema || null);
            }
        }).catch((error) => {
            if (!controller.isDestroying && !controller.isDestroyed) {
                this.errorManager?.handleError(error, { moduleName: module });
            }
        });
    }
}
