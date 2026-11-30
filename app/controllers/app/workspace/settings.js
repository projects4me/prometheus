/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppController from 'prometheus/controllers/app';
import { service } from '@ember/service';
import { action } from '@ember/object';

/**
 * The controller of the workspace Settings page: exposes the route's model to the tabs.
 *
 * @class WorkspaceSettingsController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceSettingsController extends AppController {
    /**
     * The router: tells which tab route is open and opens another
     *
     * @property router
     * @type Ember.Service
     * @for WorkspaceSettingsController
     */
    @service router;

    /**
     * The name of the open tab: the last segment of the settings route (`projects` when the route is the index)
     *
     * @property activeTab
     * @type String
     * @for WorkspaceSettingsController
     */
    get activeTab() {
        let name = this.router.currentRouteName ?? '';
        let tab = name.replace('app.workspace.settings.', '');
        return ['projects', 'environment', 'agents', 'delete'].includes(tab) ? tab : 'projects';
    }

    /**
     * Opens a tab: each tab is a route, so the URL and the back button work
     *
     * @method openTab
     * @param {String} tab The tab name
     */
    @action
    openTab(tab) {
        this.router.transitionTo(`app.workspace.settings.${tab}`);
    }
}
