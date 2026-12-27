/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { WORKSPACE_TABS, workspaceTabFor, workspaceTabRoute } from 'prometheus/utils/workspace/tabs';

/**
 * The head shared by every workspace page: name, manager, counts and cross-project links, and the tab bar. Each tab is
 * a route, so the URL and the back button work.
 *
 * @class WorkspaceHeadComponent
 * @namespace Prometheus.Components.Workspace
 * @extends Component
 *
 * @param {Workspace} workspace The workspace, with its manager loaded
 */
export default class WorkspaceHeadComponent extends Component {
    @service router;
    @service acl;

    /**
     * The tabs the user may open, in order (each tab follows the access of its route and of its own ACL context)
     *
     * @property tabs
     * @type Object[]
     */
    get tabs() {
        return WORKSPACE_TABS.filter((tab) => this.acl.hasRouteAccess(tab.route) && this.acl.checkAccess(tab.acl));
    }

    /**
     * The name of the tab of the open route
     *
     * @property activeTab
     * @type String
     */
    get activeTab() {
        return workspaceTabFor(this.router.currentRouteName);
    }

    /**
     * Opens the route of a tab
     *
     * @method openTab
     * @param {String} tab The tab name
     */
    @action
    openTab(tab) {
        let route = workspaceTabRoute(tab);
        if (route) {
            this.router.transitionTo(route, this.args.workspace.shortCode);
        }
    }
}
