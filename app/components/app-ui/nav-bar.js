/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import MD from "../../utils/metadata/metadata";
import ENV from "prometheus/config/environment";
import { action } from '@ember/object';
import Logger from "js-logger";
import { tracked } from '@glimmer/tracking';
import AppComponent from '../app';
import { service } from '@ember/service';

/**
 * This component is used to render the navbar
 *
 * @class NavBar
 * @namespace Prometheus.Components
 * @extends AppComponent
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class NavBarComponent extends AppComponent {

    /**
     * The projectId property is used in order to track it when project id get updated
     *
     * @property projectId
     * @type String
     * @for NavBar
     * @protected
     */
    @tracked projectId;

    /**
     * The trackedProject service provides id of the selected project.
     *
     * @property trackedProject
     * @type Ember.Service
     * @for NavBar
     * @private
     */
    @service trackedProject;

    /**
     * The acl service decides which entries the user may see.
     *
     * @property acl
     * @type Ember.Service
     * @for NavBar
     * @private
     */
    @service acl;

    /**
     * The router service is used to close the sidebar on phones after navigation.
     *
     * @property router
     * @type Ember.Service
     * @for NavBar
     * @private
     */
    @service router;

    /**
     * The sidebar service closes the phone sidebar after navigation.
     *
     * @property sidebar
     * @type Ember.Service
     * @for NavBar
     * @private
     */
    @service sidebar;

    /**
     * This function fetches the navigation metaData and makes it available for display
     *
     * @method constructor
     * @public
     */
    constructor() {
        Logger.debug('NavBarComponent::init()');
        super(...arguments);
        this.appPrefix = ENV.api.prefix;
        this.projectId = this.trackedProject.getProjectId();
    }

    /**
     * Navigates to the route of a navigation item. A `workspaceRelated` item gets the workspace short code of the
     * selected project, a `projectRelated` item the project short code, any other item no parameter.
     *
     * @method navigate
     * @param {Object} item The item or sub-item metadata
     * @public
     */
    @action navigate(item) {
        Logger.debug('A transition requested to route ' + item.route);
        if (item.workspaceRelated) {
            this.router.transitionTo(item.route, this.trackedProject.workspaceShortCode);
        }
        else if (item.projectRelated) {
            this.router.transitionTo(item.route, { shortcode: this.trackedProject.shortCode });
        }
        else {
            this.router.transitionTo(item.route);
        }
    }

    /**
     * This property contains the metadata for navigation. It first get the metadata, drops the entries the user
     * has no access to and then sorts it by order.
     *
     * @property navigationMeta
     * @for NavBar
     */
    get navigationMeta() {
        let navigationMeta = MD.create().getViewMeta('Navigation', 'items');
        return Object.fromEntries(
            Object.entries(navigationMeta)
                .filter(([, item]) => this.acl.checkAccess(item.aclContext))
                .sort((a, b) => a[1].order - b[1].order)
        );
    }

    /**
     * The navigation items that work across projects (projectRelated is not set).
     *
     * @property workspaceNavigationMeta
     * @for NavBar
     */
    get workspaceNavigationMeta() {
        return this._filterByProjectRelated(false);
    }

    /**
     * The navigation items that belong to the selected project (projectRelated is set).
     *
     * @property projectNavigationMeta
     * @for NavBar
     */
    get projectNavigationMeta() {
        return this._filterByProjectRelated(true);
    }

    /**
     * Keeps the order of navigationMeta and returns only the items on one side of projectRelated.
     *
     * @method _filterByProjectRelated
     * @param {Boolean} projectRelated
     * @return {Object}
     * @private
     */
    _filterByProjectRelated(projectRelated) {
        return Object.fromEntries(
            Object.entries(this.navigationMeta).filter(([, item]) => Boolean(item.projectRelated) === projectRelated)
        );
    }

    /**
     * This property contains the metadata for admin navigation.
     *
     * @property adminNavigationMeta
     * @for NavBar
     */
    get adminNavigationMeta() {
        return this._allowed('adminItems');
    }

    /**
     * The foot items, pinned to the bottom of the sidebar (the Component library).
     *
     * @property footNavigationMeta
     * @for NavBar
     */
    get footNavigationMeta() {
        return this._allowed('footItems');
    }

    /**
     * Whether the user can reach any Administration item, so a group with none shows no empty heading.
     *
     * @property hasAdminItems
     * @for NavBar
     */
    get hasAdminItems() {
        return Object.keys(this.adminNavigationMeta).length > 0;
    }

    /**
     * Whether the user can reach any foot item.
     *
     * @property hasFootItems
     * @for NavBar
     */
    get hasFootItems() {
        return Object.keys(this.footNavigationMeta).length > 0;
    }

    /**
     * The name of the selected project, for the Project group heading.
     *
     * @property projectName
     * @for NavBar
     */
    get projectName() {
        return this.trackedProject.name;
    }

    /**
     * Whether the sidebar shows only its icon strip, so the items show their labels as tooltips.
     *
     * @property collapsed
     * @for NavBar
     */
    get collapsed() {
        return this.sidebar.isMini;
    }

    /**
     * The entries of one Navigation block the user has access to.
     *
     * @method _allowed
     * @param {String} block `adminItems` or `footItems`
     * @return {Object}
     * @private
     */
    _allowed(block) {
        let items = MD.create().getViewMeta('Navigation', block);
        return Object.fromEntries(
            Object.entries(items).filter(([, item]) => this.acl.checkAccess(item.aclContext))
        );
    }
}
