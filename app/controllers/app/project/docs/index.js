/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller, { inject as controller } from '@ember/controller';

/**
 * The controller of the Docs index: it only needs to know whether the project has docs, to pick the welcome
 * state or the "pick a doc" state
 *
 * @class DocsIndex
 * @namespace Prometheus.Controllers
 * @module App.Project
 * @extends Controller
 */
export default class AppProjectDocsIndexController extends Controller {
    /**
     * The Docs controller, which owns the list
     *
     * @property docsController
     * @type Ember.Controller
     * @private
     */
    @controller('app.project.docs') docsController;

    /**
     * Whether the project has docs
     *
     * @property hasDocs
     * @type Boolean
     * @readOnly
     */
    get hasDocs() {
        return this.docsController.docs.length > 0;
    }
}
