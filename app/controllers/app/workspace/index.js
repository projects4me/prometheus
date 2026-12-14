/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import AppController from 'prometheus/controllers/app';

/**
 * The controller of the workspace Overview: exposes the route's model.
 *
 * @class WorkspaceIndexController
 * @namespace Prometheus.Controllers
 * @module App.Workspace
 * @extends AppController
 */
export default class WorkspaceIndexController extends AppController {
    @service store;
    @service router;
    @service errorManager;

    queryParams = ['page', 'sort', 'order'];

    /**
     * The page of the Projects box
     *
     * @property page
     * @type Number
     */
    @tracked page = 1;

    /**
     * The sort field of the Projects box
     *
     * @property sort
     * @type String
     */
    @tracked sort = 'Project.name';

    /**
     * The sort order of the Projects box
     *
     * @property order
     * @type String
     */
    @tracked order = 'asc';

    @service intl;

    /**
     * Whether the Add project dialog is open
     *
     * @property addingProject
     * @type Boolean
     */
    @tracked addingProject = false;

    /**
     * Opens the Add project dialog
     *
     * @method openAddProject
     */
    @action
    openAddProject() {
        this.addingProject = true;
    }

    /**
     * Closes the Add project dialog
     *
     * @method closeAddProject
     */
    @action
    closeAddProject() {
        this.addingProject = false;
    }

    /**
     * Reloads the page after a project joined, so both tables show it.
     *
     * @method projectAdded
     */
    @action
    projectAdded() {
        this.router.refresh();
    }

    /**
     * The columns of the Projects table
     *
     * @property columns
     * @type Array
     */
    get columns() {
        return [
            {
                key: 'name',
                label: this.intl.t('views.app.workspace.detail.projectColumn'),
            },
            {
                key: 'openIssueCount',
                label: this.intl.t('views.app.workspace.detail.openIssues'),
                sortable: true,
                sortKey: 'Project.openIssueCount',
            },
            {
                key: 'activeMilestoneName',
                label: this.intl.t('views.app.workspace.detail.activeMilestone'),
            },
            {
                key: 'repository',
                label: this.intl.t('views.app.workspace.detail.repository'),
            },
            {
                key: 'manager',
                label: this.intl.t('views.app.workspace.detail.projectManager'),
            },
        ];
    }

    /**
     * Sorts the projects on the field (toggling the order when it is already the sort) and shows the first page.
     *
     * @method sortData
     * @param {String} field
     */
    @action
    sortData(field) {
        this.order = field === this.sort && this.order === 'asc' ? 'desc' : 'asc';
        this.sort = field;
        this.page = 1;
    }

    /**
     * The number of projects on a page, the same as the route's
     *
     * @property pageSize
     * @type Number
     */
    pageSize = 10;

    /**
     * The offset of the first project on the shown page, for AppUi::Pager
     *
     * @property offset
     * @type Number
     */
    get offset() {
        return (Math.max(1, Number(this.page) || 1) - 1) * this.pageSize;
    }

    /**
     * Shows the page that starts at the offset AppUi::Pager asks for.
     *
     * @method changeOffset
     * @param {Number} offset
     */
    @action
    changeOffset(offset) {
        this.page = Math.floor(offset / this.pageSize) + 1;
    }

    /**
     * The name of the runtime the workspace is bound to, empty when it has none
     *
     * @property runtimeName
     * @type String
     */
    get runtimeName() {
        return this.model?.workspace?.runtime?.get('name') || '';
    }

    /**
     * The repositories that belong to the workspace rather than to a project
     *
     * @property workspaceRepositoryCount
     * @type Number
     */
    get workspaceRepositoryCount() {
        let workspace = this.model?.workspace;
        return Math.max(
            0,
            (workspace?.repositoryCount || 0) -
                (workspace?.projectRepositoryCount || 0),
        );
    }

    /**
     * The users of the shown page of members
     *
     * @property members
     * @type User[]
     */
    @tracked members = [];

    /**
     * The offset of the first member on the shown page, for AppUi::Pager
     *
     * @property membersOffset
     * @type Number
     */
    @tracked membersOffset = 0;

    /**
     * Whether Gaia may have a page of members after the shown one
     *
     * @property hasMoreMembers
     * @type Boolean
     */
    @tracked hasMoreMembers = false;

    /**
     * Whether a page of members is loading
     *
     * @property isMembersLoading
     * @type Boolean
     */
    @tracked isMembersLoading = false;

    /**
     * The number of members per page
     *
     * @property membersPageSize
     * @type Number
     */
    membersPageSize = 20;

    /**
     * Whether the members need the pager
     *
     * @property hasMembersPages
     * @type Boolean
     */
    get hasMembersPages() {
        return this.membersOffset > 0 || this.hasMoreMembers;
    }

    /**
     * Loads the page of members that starts at the offset. Gaia's workspacemember has one row per person, so nobody repeats.
     *
     * @method loadMembers
     * @param {Number} offset
     * @return {Promise}
     */
    @action
    async loadMembers(offset) {
        let workspace = this.model?.workspace;
        if (!workspace) {
            return;
        }
        this.isMembersLoading = true;
        try {
            let rows = await this.store.query('workspacemember', {
                query: `((Workspacemember.workspaceId : ${workspace.id}))`,
                rels: 'user',
                limit: this.membersPageSize,
                page: Math.floor(offset / this.membersPageSize) + 1,
            });
            let users = await Promise.all(rows.map((row) => row.user));
            if (isDestroying(this) || isDestroyed(this)) {
                return;
            }
            this.members = users.filter(Boolean);
            this.membersOffset = offset;
            this.hasMoreMembers = rows.length >= this.membersPageSize;
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'workspace' });
        } finally {
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.isMembersLoading = false;
            }
        }
    }

    /**
     * The shown page of activities, grouped by the date they were created on
     *
     * @property activityGroups
     * @type Object
     */
    @tracked activityGroups = {};

    /**
     * The offset of the first activity on the shown page, for AppUi::Pager
     *
     * @property activitiesOffset
     * @type Number
     */
    @tracked activitiesOffset = 0;

    /**
     * Whether Gaia may have a page of activities after the shown one
     *
     * @property hasMoreActivities
     * @type Boolean
     */
    @tracked hasMoreActivities = false;

    /**
     * Whether a page of activities is loading
     *
     * @property isActivitiesLoading
     * @type Boolean
     */
    @tracked isActivitiesLoading = false;

    /**
     * Whether the last load of activities failed
     *
     * @property hasActivitiesError
     * @type Boolean
     */
    @tracked hasActivitiesError = false;

    /**
     * The number of activities per page
     *
     * @property activitiesPageSize
     * @type Number
     */
    activitiesPageSize = 10;

    /**
     * The number of activities on the shown page
     *
     * @property activitiesCount
     * @type Number
     */
    @tracked activitiesCount = 0;

    /**
     * The counter of activity loads; a load that is no longer the latest drops its result
     *
     * @property activitiesRequest
     * @type Number
     * @private
     */
    activitiesRequest = 0;

    /**
     * The offset of the page the last load asked for, which a retry reloads
     *
     * @property activitiesRequestedOffset
     * @type Number
     * @private
     */
    activitiesRequestedOffset = 0;

    /**
     * Whether the workspace has any activity on the shown page
     *
     * @property hasActivities
     * @type Boolean
     */
    get hasActivities() {
        return this.activitiesCount > 0;
    }

    /**
     * Whether the activities need the pager
     *
     * @property hasActivitiesPages
     * @type Boolean
     */
    get hasActivitiesPages() {
        return this.activitiesOffset > 0 || this.hasMoreActivities;
    }

    /**
     * Groups the activities by the date they were created on, like the project Overview does.
     *
     * @method groupActivities
     * @param {Activity[]} activities
     * @return {Object}
     * @protected
     */
    groupActivities(activities) {
        let groups = {};
        activities.forEach((activity) => {
            let dateCreated = activity.get('dateCreated').substring(0, 10);
            groups[dateCreated] = groups[dateCreated] || { dateCreated, data: [] };
            groups[dateCreated].data.push(activity);
        });
        return groups;
    }

    /**
     * Shows the first page of the workspace's activities, dropping what an earlier workspace left.
     *
     * @method resetActivities
     * @return {Promise}
     */
    @action
    resetActivities() {
        this.activityGroups = {};
        this.activitiesCount = 0;
        this.activitiesOffset = 0;
        this.hasMoreActivities = false;
        this.hasActivitiesError = false;
        return this.loadActivities(0);
    }

    /**
     * Retries the page of activities that failed to load.
     *
     * @method retryActivities
     * @return {Promise}
     */
    @action
    retryActivities() {
        return this.loadActivities(this.activitiesRequestedOffset);
    }

    /**
     * Loads the page of activities (newest first) that starts at the offset and replaces the timeline with it.
     *
     * @method loadActivities
     * @param {Number} offset
     * @return {Promise}
     */
    @action
    async loadActivities(offset) {
        let workspace = this.model?.workspace;
        if (!workspace) {
            return;
        }
        let token = ++this.activitiesRequest;
        this.activitiesRequestedOffset = offset;
        this.isActivitiesLoading = true;
        this.hasActivitiesError = false;
        try {
            let rows = await this.store.query('activity', {
                query: `((Activity.relatedTo : workspace) AND (Activity.relatedId : ${workspace.id}))`,
                sort: 'Activity.dateCreated',
                order: 'DESC',
                limit: this.activitiesPageSize,
                page: Math.floor(offset / this.activitiesPageSize) + 1,
            });
            if (
                isDestroying(this) ||
                isDestroyed(this) ||
                this.model?.workspace !== workspace ||
                token !== this.activitiesRequest
            ) {
                // the controller moved to another workspace, or a newer load started, while this page was loading
                return;
            }
            let activities = rows.slice();
            this.activityGroups = this.groupActivities(activities);
            this.activitiesCount = activities.length;
            this.activitiesOffset = offset;
            this.hasMoreActivities = rows.meta?.links
                ? Boolean(rows.meta.links.next)
                : rows.length >= this.activitiesPageSize;
        } catch (error) {
            if (
                !isDestroying(this) &&
                !isDestroyed(this) &&
                this.model?.workspace === workspace &&
                token === this.activitiesRequest
            ) {
                this.hasActivitiesError = true;
            }
            this.errorManager.handleLoadError(error, { moduleName: 'workspace' });
        } finally {
            if (
                !isDestroying(this) &&
                !isDestroyed(this) &&
                this.model?.workspace === workspace &&
                token === this.activitiesRequest
            ) {
                this.isActivitiesLoading = false;
            }
        }
    }

    /**
     * The shown page of the workspace's open milestones, one row per milestone name
     *
     * @property milestones
     * @type Workspacemilestone[]
     */
    @tracked milestones = [];

    /**
     * The offset of the first milestone on the shown page, for AppUi::Pager
     *
     * @property milestonesOffset
     * @type Number
     */
    @tracked milestonesOffset = 0;

    /**
     * Whether Gaia may have a page of milestones after the shown one
     *
     * @property hasMoreMilestones
     * @type Boolean
     */
    @tracked hasMoreMilestones = false;

    /**
     * Whether a page of milestones is loading
     *
     * @property isMilestonesLoading
     * @type Boolean
     */
    @tracked isMilestonesLoading = false;

    /**
     * Whether the latest page of milestones failed to load, for the retry state
     *
     * @property hasMilestonesError
     * @type Boolean
     */
    @tracked hasMilestonesError = false;

    /**
     * The offset of the page the last milestones load asked for, which a retry reloads
     *
     * @property pendingMilestonesOffset
     * @type Number
     * @private
     */
    pendingMilestonesOffset = 0;

    /**
     * Sequence number of the latest milestones request; older responses are ignored.
     *
     * @property milestonesRequest
     * @type Number
     * @private
     */
    milestonesRequest = 0;

    /**
     * Loads the milestones page again, the retry of a failed load
     *
     * @method retryMilestones
     * @return {Promise}
     */
    @action
    retryMilestones() {
        return this.loadMilestones(this.pendingMilestonesOffset);
    }

    /**
     * The number of milestones per page
     *
     * @property milestonesPageSize
     * @type Number
     */
    milestonesPageSize = 5;

    /**
     * Whether the milestones need the pager
     *
     * @property hasMilestonesPages
     * @type Boolean
     */
    get hasMilestonesPages() {
        return this.milestonesOffset > 0 || this.hasMoreMilestones;
    }

    /**
     * Loads the page of milestones that starts at the offset. Gaia's workspacemilestone has one row per milestone
     * name, so a name used in several projects shows once.
     *
     * @method loadMilestones
     * @param {Number} offset
     * @return {Promise}
     */
    @action
    async loadMilestones(offset) {
        let workspace = this.model?.workspace;
        if (!workspace) {
            return;
        }
        let token = ++this.milestonesRequest;
        this.isMilestonesLoading = true;
        this.hasMilestonesError = false;
        this.pendingMilestonesOffset = offset;
        try {
            let rows = await this.store.query('workspacemilestone', {
                query: `((Workspacemilestone.workspaceId : ${workspace.id}))`,
                limit: this.milestonesPageSize,
                page: Math.floor(offset / this.milestonesPageSize) + 1,
            });
            if (
                isDestroying(this) ||
                isDestroyed(this) ||
                this.model?.workspace !== workspace ||
                token !== this.milestonesRequest
            ) {
                return;
            }
            this.milestones = rows.slice();
            this.milestonesOffset = offset;
            this.hasMoreMilestones = rows.length >= this.milestonesPageSize;
        } catch (error) {
            if (
                !isDestroying(this) &&
                !isDestroyed(this) &&
                token === this.milestonesRequest
            ) {
                this.hasMilestonesError = true;
            }
            this.errorManager.handleLoadError(error, { moduleName: 'workspace' });
        } finally {
            if (
                !isDestroying(this) &&
                !isDestroyed(this) &&
                token === this.milestonesRequest
            ) {
                this.isMilestonesLoading = false;
            }
        }
    }
}
