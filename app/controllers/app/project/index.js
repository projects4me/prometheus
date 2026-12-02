/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from "@ember/service";
import PrometheusCreateController from "prometheus/controllers/prometheus/create";
import format from "../../../utils/data/format";
import _ from "lodash";
import { inject as controller } from '@ember/controller';
import { computed, action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import $ from "jquery";
import { A } from '@ember/array';
import * as dates from 'prometheus/utils/date';
import { pushRecords } from 'prometheus/utils/array/record-list';
import { toArray } from 'prometheus/utils/array/to-array';
import ListLoader from 'prometheus/utils/state/list-loader';
import { getIssuecount } from 'prometheus/helpers/get-issuecount';
import { getTimelog } from 'prometheus/helpers/get-timelog';

/**
 * This is the index page of the project, index page for the project is
 * basically the detail page for it.
 *
 * @class AppProjectIndexController
 * @namespace Prometheus.Controllers
 * @module App.Project
 * @extends Prometheus
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class AppProjectIndexController extends PrometheusCreateController {
    /**
     * Toasts service, shows the messages to the user
     *
     * @property toasts
     * @type Service
     * @private
     */
    @service toasts;


    /**
     * This object holds all of the information that we need to create our schema and also need to 
     * render the template (in future).
     * @property metadata
     * @type Object
     * @for AppProjectConversationController
     * @private
     */
    metadata = {
        sections: [
            {
                name: "memberDelete",
                fields: [
                    {
                        name: "reAssignIssues",
                        validations: {
                            default: {
                                type: "string",
                                rules: [
                                    {
                                        name: "required"
                                    }
                                ]
                            }
                        }
                    }
                ]
            }
        ]
    }
    
    /**
     * Query params that the controller support.
     *
     * @property queryParams
     * @type Array
     * @for AppProjectIndexController
     * @public
     */
    queryParams = ['s_id'];

    /**
     * This function is called on the initialization of the controller. In this function
     * we're calling setupSchema method in order to generate schema, by analyzing metadata
     * defined in the controller, that will be used to validate the form of the template. It also
     * builds the loader of the Project Milestones box.
     *
     * @method constructor
     * @public
     */    
    constructor() {
        super(...arguments);
        this.setupSchema();
        this.milestoneList = new ListLoader({
            store: this.store,
            modelName: 'milestone',
            pageSize: this.milestonesPageSize,
            owner: this,
            buildRequest: ({ page }) => ({
                query: `(Milestone.projectId : ${this.trackedProject.getProjectId()})`,
                sort: 'Milestone.startDate',
                order: 'DESC',
                page
            })
        });
    }    

    /**
     * This flag is used to show or hide the modal dialog box
     * for adding new members
     *
     * @property addTagDialog
     * @type bool
     * @for Index
     * @private
     */
    addMemberDialog = false;

    /**
     * This field is used to show or hide the modal dialog box
     * for deleting a member
     *
     * @property deleteMemberDialog
     * @type bool
     * @for Index
     * @private
     */
    @tracked deleteMemberDialog = false;
    
    /**
     * Selected user to reassign issues after member deletion
     * @property selectedNewIssuesAssignee 
     * @type Object
     * @for Index
     * @public
     */
    @tracked selectedNewIssuesAssignee = null;

    /**
     * This flag is used to show or hide the modal dialog box
     * for editing milestones
     *
     * @property milestoneDialog
     * @type bool
     * @for Index
     * @private
     */
    milestoneDialog = false;

    /**
     * This field stores the selected user in the delete member dialog.
     *
     * @property selectedUser
     * @type string
     * @for Index
     * @public
     */
    @tracked selectedUser = null;    

    /**
     * This field stores the selected users in the add members dialog
     *
     * @property selectedUsers
     * @type array
     * @for Index
     * @public
     */
    @tracked selectedUsers = [];

    /**
     * We are injecting the app controller as it contains the system
     * roles, users and projects
     *
     * @property appController
     * @type Prometheus.App.Controller
     * @for Index
     * @private
     */
    @controller('app') appController;

    /**
     * This is the list of users fetched by the app controller
     *
     * @property usersList
     * @type array
     * @for Index
     * @private
     */
    @computed('model', 'model.members')
    get usersList() {
        let currentMembers = this.currentMembers;
        let usersList = this.get('appController.usersList');
        return (_.differenceWith(usersList, currentMembers, _.isEqual));
    }

    /**
     * This is the list of members in the project formatted to be used by 
     * the field relate component.
     * 
     * @property currentMembers
     * @for Index
     * @public
     */
    get currentMembers() {
        return (new format(this)).getSelectList(this.get('model.members'));
    }

    /**
     * Returns list of project members excluding the selected member.
     * Used for reassigning issues when deleting a member.
     * 
     * @property otherMembers
     * @for Index
     * @public 
     */
    get otherMembers() {
        let members = this.currentMembers;
        return members.filter(member => member.value !== this.selectedUser?.id);
    }

    milestoneTypes = [
        { "label": "Milestone", "value": "milestone" },
        { "label": "Version", "value": "version" },
        { "label": "Patch", "value": "patch" },
        { "label": "Release", "value": "release" },
        { "label": "Sprint", "value": "sprint" },
    ];

    milestoneStatuses = [
        { "label": "Completed", "value": "completed" },
        { "label": "Closed", "value": "closed" },
        { "label": "In Progress", "value": "in_progress" },
        { "label": "Planned", "value": "planned" },
        { "label": "Complete", "value": "complete" },
        { "label": "Overdue", "value": "overdue" },
        { "label": "Deferred", "value": "deferred" },
        { "label": "Failed", "value": "failed" },
    ];

    /**
     * Selected milestone id for the estimated vs spent chart (newest by dateCreated is default).
     *
     * @property selectedMilestoneId
     * @type {string|null}
     * @for AppProjectIndexController
     * @public
     */
    @tracked selectedMilestoneId = null;

    /**
     * Every milestone of the project (id, name and dateCreated only), for the chart's milestone dropdown.
     *
     * @property chartMilestones
     * @type {Array}
     * @for AppProjectIndexController
     * @public
     */
    @tracked chartMilestones = [];

    /**
     * Chart milestones ordered by `dateCreated` descending (newest first).
     *
     * @property milestonesByDateCreatedDesc
     * @for AppProjectIndexController
     * @public
     */
    get milestonesByDateCreatedDesc() {
        let list = this.chartMilestones;
        if (!list?.length) {
            return [];
        }
        return [...list].sort((a, b) => {
            let da = a.get('dateCreated') || '';
            let db = b.get('dateCreated') || '';
            return db.localeCompare(da);
        });
    }

    /**
     * Number of milestones requested per page of the Project Milestones box.
     *
     * @property milestonesPageSize
     * @type {number}
     * @for AppProjectIndexController
     * @public
     */
    milestonesPageSize = 5;

    /**
     * Current page of the Project Milestones box (1-based); controller state, not a query param.
     *
     * @property milestonesPage
     * @type {number}
     * @for AppProjectIndexController
     * @public
     */
    @tracked milestonesPage = 1;

    /**
     * The page last requested, which a retry loads again.
     *
     * @property pendingMilestonesPage
     * @type {number}
     * @default 1
     * @private
     */
    pendingMilestonesPage = 1;

    /**
     * The milestones of the current page.
     *
     * @property milestones
     * @type {Array}
     * @for AppProjectIndexController
     * @public
     */
    get milestones() {
        return this.milestoneList.items;
    }

    /**
     * Whether Gaia has a page of milestones after the current one.
     *
     * @property hasNextMilestones
     * @type {boolean}
     * @for AppProjectIndexController
     * @public
     */
    get hasNextMilestones() {
        return this.milestoneList.hasNext;
    }

    /**
     * Whether a page of milestones is loading.
     *
     * @property isMilestonesLoading
     * @type {boolean}
     * @for AppProjectIndexController
     * @public
     */
    get isMilestonesLoading() {
        return this.milestoneList.isLoading;
    }

    /**
     * The error of the latest page load.
     *
     * @property milestonesError
     * @for AppProjectIndexController
     * @public
     */
    get milestonesError() {
        return this.milestoneList.error;
    }

    /**
     * The activities of the project grouped by the day they were created on, for AppUi::Timeline.
     *
     * @property activityGroups
     * @type Object
     * @public
     */
    @tracked activityGroups = {};

    /**
     * Whether Gaia may have more activities than the loaded pages.
     *
     * @property hasMoreActivities
     * @type Boolean
     * @public
     */
    @tracked hasMoreActivities = false;

    /**
     * Whether a page of activities is loading.
     *
     * @property isActivitiesLoading
     * @type Boolean
     * @public
     */
    @tracked isActivitiesLoading = false;

    /**
     * The activities per page.
     *
     * @property activitiesPageSize
     * @type Number
     * @default 10
     * @public
     */
    activitiesPageSize = 10;

    /**
     * The activities loaded so far, newest first.
     *
     * @property loadedActivities
     * @type Array
     * @private
     */
    loadedActivities = [];

    /**
     * The last page of activities loaded.
     *
     * @property activitiesPage
     * @type Number
     * @private
     */
    activitiesPage = 0;

    /**
     * Counts the resets, so a page requested before a reset is ignored when it arrives.
     *
     * @property activitiesGeneration
     * @type Number
     * @private
     */
    activitiesGeneration = 0;

    /**
     * Whether the project has any activity to show.
     *
     * @property hasActivities
     * @type Boolean
     * @public
     */
    get hasActivities() {
        return Object.keys(this.activityGroups).length > 0;
    }

    /**
     * Groups the activities by the date they were created on.
     *
     * @method groupActivities
     * @param {Array} activities
     * @return {Object}
     * @private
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
     * Drops the activities an earlier project left and loads the first page.
     *
     * @method resetActivities
     * @return {Promise}
     * @public
     */
    @action
    resetActivities() {
        this.activitiesGeneration += 1;
        this.loadedActivities = [];
        this.activitiesPage = 0;
        this.activityGroups = {};
        this.hasMoreActivities = false;
        this.isActivitiesLoading = false;
        return this.loadMoreActivities();
    }

    /**
     * Loads the next page of activities (newest first) and adds it to the timeline.
     *
     * @method loadMoreActivities
     * @return {Promise}
     * @public
     */
    @action
    async loadMoreActivities() {
        let projectId = this.trackedProject.getProjectId();
        if (!projectId || this.isActivitiesLoading) {
            return;
        }
        let generation = this.activitiesGeneration;
        this.isActivitiesLoading = true;
        try {
            let rows = await this.store.query('activity', {
                query: `((Activity.relatedId : ${projectId}) AND (Activity.relatedTo : project))`,
                sort: 'Activity.dateCreated',
                order: 'DESC',
                limit: this.activitiesPageSize,
                page: this.activitiesPage + 1
            });
            if (this.isDestroying || this.isDestroyed || generation !== this.activitiesGeneration) {
                // the controller moved to another project while this page was loading
                return;
            }
            this.activitiesPage += 1;
            let known = new Set(this.loadedActivities.map((activity) => activity.get('id')));
            let fresh = rows.slice().filter((activity) => !known.has(activity.get('id')));
            this.loadedActivities = [...this.loadedActivities, ...fresh];
            this.activityGroups = this.groupActivities(this.loadedActivities);
            this.hasMoreActivities = rows.length >= this.activitiesPageSize;
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'project' });
        } finally {
            if (!this.isDestroying && !this.isDestroyed && generation === this.activitiesGeneration) {
                this.isActivitiesLoading = false;
            }
        }
    }

    /**
     * Loads a page of milestones and attaches to each the project issues the route already loaded.
     *
     * @method loadMilestonesPage
     * @param {number} page
     * @returns {Promise}
     * @public
     */
    async loadMilestonesPage(page) {
        this.pendingMilestonesPage = page;
        let records = await this.milestoneList.run({ page });
        // The shown page (and so the pager) only moves once its rows have loaded
        if (records && this.pendingMilestonesPage === page) {
            this.milestonesPage = page;
        }
        this.attachIssues(records);
    }

    /**
     * Attaches to the milestones the issues (issuetime) that belong to them.
     *
     * @method attachIssues
     * @param {Array} milestones
     * @private
     */
    attachIssues(milestones) {
        if (!milestones || this.isDestroying || this.isDestroyed) {
            return;
        }
        milestones.forEach((milestone) => {
            let milestoneIssues = this.issuetime?.filter((item) => item.milestoneId === milestone.get('id'));
            if (milestoneIssues !== undefined) {
                pushRecords(milestone.get('issues'), milestoneIssues);
            }
        });
    }

    /**
     * Loads the page again, the retry of a failed page.
     *
     * @method retryMilestones
     * @public
     */
    @action
    retryMilestones() {
        return this.loadMilestonesPage(this.pendingMilestonesPage);
    }

    /**
     * Shows another page of milestones.
     *
     * @method changeMilestonesPage
     * @param {number} page
     * @public
     */
    @action
    changeMilestonesPage(page) {
        return this.loadMilestonesPage(page);
    }

    /**
     * The offset of the first milestone on the shown page, for AppUi::Pager.
     *
     * @property milestonesOffset
     * @type {number}
     * @public
     */
    get milestonesOffset() {
        return (this.milestonesPage - 1) * this.milestonesPageSize;
    }

    /**
     * Shows the page that starts at the offset AppUi::Pager asks for.
     *
     * @method changeMilestonesOffset
     * @param {number} offset
     * @public
     */
    @action
    changeMilestonesOffset(offset) {
        return this.changeMilestonesPage(Math.floor(offset / this.milestonesPageSize) + 1);
    }

    /**
     * Options for the estimated vs spent milestone filter (relate field shape).
     *
     * @property estimatedSpentMilestoneOptions
     * @for AppProjectIndexController
     * @public
     */
    get estimatedSpentMilestoneOptions() {
        return this.milestonesByDateCreatedDesc.map((m) => ({
            value: m.get('id'),
            label: m.get('name') || m.get('id'),
        }));
    }

    /**
     * Issues for the selected milestone (ChartEstimatedspent expects an Ember array-like with get/objectAt).
     *
     * @property estimatedSpentChartIssues
     * @for AppProjectIndexController
     * @public
     */
    get estimatedSpentChartIssues() {
        if (!this.selectedMilestoneId) {
            return A();
        }
        return A((this.issuetime || []).filter((issue) => issue.milestoneId === this.selectedMilestoneId));
    }

    /**
     * Whether the chart has at least one issue to plot.
     *
     * @property hasEstimatedSpentChartData
     * @for AppProjectIndexController
     * @public
     */
    get hasEstimatedSpentChartData() {
        let issues = this.estimatedSpentChartIssues;
        if (!issues) {
            return false;
        }
        let len = issues.length;
        return len > 0;
    }

    /**
     * Sets the default milestone for the chart to the most recently created milestone.
     *
     * @method setDefaultMilestoneForEstimatedSpentChart
     * @public
     */
    setDefaultMilestoneForEstimatedSpentChart() {
        let sorted = this.milestonesByDateCreatedDesc;
        this.selectedMilestoneId = sorted[0] ? sorted[0].get('id') : null;
    }

    /**
     * @action onEstimatedSpentMilestoneChange
     * @param {Object} option
     * @public
     */
    @action
    onEstimatedSpentMilestoneChange(option) {
        this.selectedMilestoneId = option?.value ?? null;
    }

    /**
     * This action is used to allow navigation to a user to a project related
     * page
     *
     * @method navigateToProjectPage
     * @param {String} entity This is the entity the user wants to navigate to
     * @param {String} query The params passed in the format of encoded URL string
     * @public
     */
    @action navigateToProjectPage(entity, query) {
        Logger.debug("AppProjectIndexController::navigateToProjectPage(" + entity + "," + query + ")");
        this.router.transitionTo('app.project.' + entity, { shortcode: this.trackedProject.shortCode });
    }

    /**
     * This action is used to allow navigation to a user to a project related
     * page
     *
     * @method navigateToProjectPage
     * @param {String} entity This is the entity the user wants to navigate to
     * @param {String} query The params passed in the format of encoded URL string
     * @public
     */
    @action navigateToIssuePage(issueNumber) {
        Logger.debug("AppProjectIndexController::navigateToIssuePage(" + issueNumber + ")");
        this.router.transitionTo('app.project.issue.page', { shortcode: this.trackedProject.shortCode, issue_number: issueNumber });
    }

    /**
     * This action is used to navigate the user to the project's edit page
     *
     * @method editProject
     * @param {String} projectShortCode
     * @public
     */
    @action editProject(projectShortCode) {
        Logger.debug('Prometheus.App.Projects.Edit::editProject(' + projectShortCode + ')');
        this.router.transitionTo('app.projects.edit', projectShortCode);
        Logger.debug('-Prometheus.App.Projects.Edit::editProject');
    }

    /**
     * The statuses that count as open (the same sets as the get-issuecount helper).
     *
     * @property OPEN_STATUSES
     * @type Array
     * @private
     */
    OPEN_STATUSES = ['new', 'in_progress', 'pending', 'feedback'];

    /**
     * The five newest issues of the project, for the Latest issues table.
     *
     * @property latestIssues
     * @type Array
     * @public
     */
    get latestIssues() {
        return toArray(this.issuetime).slice(0, 5);
    }

    /**
     * The columns of the Latest issues table.
     *
     * @property latestIssueColumns
     * @type Array
     * @public
     */
    get latestIssueColumns() {
        let label = (key) => this.intl.t(`views.app.project.detail.latestIssueColumns.${key}`);
        return [
            { key: 'issueNumber', label: label('number') },
            { key: 'subject', label: label('subject'), role: 'main' },
            { key: 'status', label: label('status') },
            { key: 'assignee', label: label('assignee'), role: 'opt' },
        ];
    }

    /**
     * The number of issues that are not closed.
     *
     * @property openIssuesCount
     * @type Number
     * @public
     */
    get openIssuesCount() {
        return getIssuecount([toArray(this.issuetime), 'open']);
    }

    /**
     * The number of issues that are closed.
     *
     * @property closedIssuesCount
     * @type Number
     * @public
     */
    get closedIssuesCount() {
        return getIssuecount([toArray(this.issuetime), 'closed']);
    }

    /**
     * The number of open issues whose end date has passed.
     *
     * @property overdueIssuesCount
     * @type Number
     * @public
     */
    get overdueIssuesCount() {
        let today = new Date();
        today.setHours(0, 0, 0, 0);
        return toArray(this.issuetime).filter((issue) => {
            if (!this.OPEN_STATUSES.includes(issue.status) || !issue.endDate) {
                return false;
            }
            let end = new Date(issue.endDate);
            return !Number.isNaN(end.getTime()) && end < today;
        }).length;
    }

    /**
     * The hours spent on the project's issues.
     *
     * @property spentHours
     * @type Number
     * @public
     */
    get spentHours() {
        return getTimelog([toArray(this.issuetime), 'spent']);
    }

    /**
     * The hours estimated on the project's issues.
     *
     * @property estimatedHours
     * @type Number
     * @public
     */
    get estimatedHours() {
        return getTimelog([toArray(this.issuetime), 'estimated']);
    }

    /**
     * Spent against estimated as a percentage, for the Spent tile's bar. It is capped by the bar itself.
     *
     * @property spentProgress
     * @type Number
     * @public
     */
    get spentProgress() {
        return this.estimatedHours > 0 ? Math.round((this.spentHours / this.estimatedHours) * 100) : 0;
    }

    /**
     * The open issues counted per status, for the list beside the donut.
     *
     * @property openStatusRows
     * @type Array
     * @public
     */
    get openStatusRows() {
        let counts = {};
        toArray(this.issuetime).forEach((issue) => {
            if (this.OPEN_STATUSES.includes(issue.status)) {
                counts[issue.status] = (counts[issue.status] || 0) + 1;
            }
        });
        return Object.keys(counts).map((status) => ({ status, count: counts[status] }));
    }

    /**
     * Whether the Members box lists every member (otherwise the first eight).
     *
     * @property showAllMembers
     * @type Boolean
     * @default false
     */
    @tracked showAllMembers = false;

    /**
     * The members the box lists.
     *
     * @property visibleMembers
     * @type Array
     * @public
     */
    get visibleMembers() {
        let members = toArray(this.model.members);
        return this.showAllMembers ? members : members.slice(0, 8);
    }

    /**
     * The members the box hides until "Show all".
     *
     * @property hiddenMembersCount
     * @type Number
     * @public
     */
    get hiddenMembersCount() {
        return this.showAllMembers ? 0 : Math.max(0, toArray(this.model.members).length - 8);
    }

    /**
     * Lists every member.
     *
     * @method showAllMembersAction
     * @public
     */
    @action revealAllMembers() {
        this.showAllMembers = true;
    }

    /**
     * Whether the About text rows show in full (otherwise they stop at six lines).
     *
     * @property aboutExpanded
     * @type Boolean
     * @default false
     */
    @tracked aboutExpanded = false;

    /**
     * Whether any About text row is long enough to need the "Show more" toggle.
     *
     * @property aboutIsLong
     * @type Boolean
     * @public
     */
    get aboutIsLong() {
        return [this.model.description, this.model.vision, this.model.scope].some((text) => (text || '').length > 300);
    }

    /**
     * Toggles the About text rows between six lines and the full text.
     *
     * @method toggleAbout
     * @public
     */
    @action toggleAbout() {
        this.aboutExpanded = !this.aboutExpanded;
    }

    /**
     * Opens the new issue form of the project.
     *
     * @method newIssue
     * @public
     */
    @action newIssue() {
        this.router.transitionTo('app.project.issue.create', this.trackedProject.shortCode);
    }

    /**
     * This function is used to add a new member to the project
     *
     * @method addMembers
     */
    @action async addMembers() {
        Logger.debug('AppProjectIndexController:addMembers');
        let _self = this;

        let selectedUsers = _self.selectedUsers;

        if (selectedUsers !== null && selectedUsers.length > 0) {
            try {
                await Promise.all(selectedUsers.map(async (selectedUser) => {
                    let user = _self.store.peekRecord('user', selectedUser.value);

                    let membership = _self.store.createRecord('membership', {
                        userId: user.id,
                        projectId: _self.model.id,
                        user,
                        project: _self.model
                    });

                    let data = await membership.save();
                    pushRecords(_self.model.memberships, [data]);
                    pushRecords(_self.model.members, [user]);

                    _self.toasts.show({ kind: 'success', text: _self.intl.t("views.app.project.detail.membership.added", { user: user.get('name') }) });
                }));
            } catch (error) {
                _self.errorManager.handleError(error);
            }

            _self.selectedUsers = [];
        } else {
            _self.toasts.show({ kind: 'error', text: _self.intl.t("views.app.project.detail.membership.missing") });
        }

        _self.send('removeAddMemberModal');
        Logger.debug('-AppProjectIndexController:addMembers');
    }

    /**
     * This function is called when the milestone type is
     * being selected
     *
     * @method selectMilestoneType
     * @param {Object} target
     * @public
     */
    @action selectMilestoneType(target) {
        Logger.debug('Prometheus.Controllers.Project.Index::selectMileStoneType');
        this.set('newMilestone.milestoneType', target.value);
        Logger.debug('-Prometheus.Controllers.Project.Index::selectMileStoneType');
    }

    /**
     * This function is called when the milestone status is
     * being selected
     *
     * @method selectMilestoneStatus
     * @param {Object} target
     * @public
     */
    @action selectMilestoneStatus(target) {
        Logger.debug('Prometheus.Controllers.Project.Index::selectMileStoneStatus');
        this.set('newMilestone.status', target.value);
        Logger.debug('-Prometheus.Controllers.Project.Index::selectMileStoneStatus');
    }

    /**
     * This function is called when the start date field is changed
     *
     * @method milestoneStartDateChanged
     * @param {String} date
     * @public
     */
    @action milestoneStartDateChanged(date) {
        Logger.debug('Prometheus.Controllers.Project.Index::startDateChanged(' + date + ')');
        if (this.newMilestone !== undefined) {
            this.newMilestone.set('startDate', date);
        }
        Logger.debug('Prometheus.Controllers.Project.Index::startDateChanged');
    }

    /**
     * This function is called when the end date field is changed
     *
     * @method milestonEndDateChanged
     * @param {String} date
     * @public
     */
    @action milestoneEndDateChanged(date) {
        Logger.debug('Prometheus.Controllers.Projects.Index::endDateChanged(' + date + ')');
        if (this.newMilestone !== undefined) {
            this.newMilestone.set('endDate', date);
        }
        Logger.debug('Prometheus.Controllers.Projects.Index::endDateChanged');
    }


    /**
     * This function is used to save a milestone
     *
     * @method saveMilestone
     * @public
     * @todo validate milestone information
     */
    @action saveMilestone() {
        Logger.debug('Prometheus.Controllers.Project.Index::saveMilestone');
        let _self = this;
        let newMilestone = _self.get('newMilestone');

        let isUpdate = (newMilestone.get('id') != undefined);

        if (newMilestone.get('name') !== null
            && newMilestone.get('startDate') !== null
            && newMilestone.get('endDate') !== null
            && newMilestone.get('typeDate') !== null
            && newMilestone.get('statusDate') !== null) {

            newMilestone.set('projectId', _self.get('model.id'));

            // Add milestone to the system
            newMilestone.save().then(function (data) {
                if (!isUpdate) {
                    _self.chartMilestones = [..._self.chartMilestones, data];
                    // The newest start date comes first, so show page 1 again
                    _self.loadMilestonesPage(1);
                }

                _self.toasts.show({ kind: 'success', text: _self.intl.t("views.app.project.detail.milestone.added", { name: data.get('name') }) });
            });
        } else {
            _self.toasts.show({ kind: 'error', text: _self.intl.t("views.app.project.detail.milestone.missing") });
        }

        _self.send('removeMilestoneDialog');
        Logger.debug('-Prometheus.Controllers.Project.Index::saveMilestone');
    }

    /**
     * This function is used to edit the milestone dialog box
     *
     * @method editMilestone
     * @public
     */
    @action editMilestone(milestone, event) {
        let _self = this;
        _self.set('newMilestone', milestone);
        _self.set('milestoneDialog', true);
        event.preventDefault();
        event.stopPropagation();
    }

    /**
     * This function is used to show the add members dialog box
     *
     * @method showDialog
     * @public
     */
    @action showAddMemberDialog() {
        this.set('addMemberDialog', true);
    }

    /**
     * This function is used to show the delete member dialog box.
     *
     * @method showDeleteMemberDialog
     * @public
     */
    @action showDeleteMemberDialog(member) {
        this.deleteMemberDialog = true;
        this.selectedUser = member;
    }

    /**
     * This function is used to hide the delete member modal.
     *
     * @method removeDeleteMemberModal
     * @public
     */
    @action removeDeleteMemberModal() {
        if (this.isDestroyed || this.isDestroying) return;
        this.deleteMemberDialog = false;
        this.selectedNewIssuesAssignee = null;
    }

    /**
     * This property returns the model for the member delete form.
     * 
     * @property reAssignIssuesModel
     */
    get reAssignIssuesModel() {
        return {
            reAssignIssues: this.selectedNewIssuesAssignee?.value
        }
    }

    /**
     * Deletes a member from the project and reassigns their issues to another user.
     * 
     * @returns {Promise} Resolves when the member is successfully deleted, rejects on validation failure or error
     * @method deleteMember
     * @throws Will throw an error if the deletion fails
     */
    @action deleteMember() {
        return new Promise((resolve, reject) => {
            this.validate(this.reAssignIssuesModel, "memberDelete").then(async (validation) => {
                if (validation.isValid) {
                    let memberships = await this.model.memberships;
                    let membership = memberships.find((membership) => membership.userId === this.selectedUser.id);
                    let _self = this;
            
                    try {
                        membership.deleteRecord();
                        await membership.save({             
                            adapterOptions: {
                                queryParams: {
                                    newAssigneeId: this.selectedNewIssuesAssignee.value
                                }
                            }
                        });
            
                        this.model.memberships = toArray(this.model.memberships).filter((membership) => membership.userId !== this.selectedUser.id);
                        this.model.members = toArray(this.model.members).filter((member) => member.id !== this.selectedUser.id);
                        this.removeDeleteMemberModal();
            
                        this.toasts.show({ kind: 'success', text: this.intl.t("views.app.project.detail.membership.deleted", { user: this.selectedUser.name }) });
                        resolve();
                    } catch(error) {
                        _self.errorManager.handleError(error);
                        reject();
                    }
                } else {
                    this._showError(validation.errors, "project");
                    reject();
                }
            });
        });
    }
    
    /**
     * This function is used to hide the add member modal
     *
     * @method removeAddMemberModal
     * @public
     */
    @action removeAddMemberModal() {
        if (this.isDestroyed || this.isDestroying) return;
        this.set('addMemberDialog', false);
        this.selectedUsers = [];
    }

    /**
     * This function is used to show the milestone dialog box
     *
     * @method showMilestoneDialog
     * @public
     */
    @action showMilestoneDialog() {
        let _self = this;
        _self.send('resetNewMilestone');
        _self.set('milestoneDialog', true);
    }

    /**
     * This function is used to hide the milestone dialog
     *
     * @method removeMilestoneDialog
     * @public
     */
    @action removeMilestoneDialog() {
        let _self = this;

        if (_self.get('newMilestone.id') !== undefined) {
            _self.get('newMilestone').rollbackAttributes();
        }

        _self.send('resetNewMilestone');
        _self.set('milestoneDialog', false);
    }

    /**
     * This function is used to reset the newMilestone
     *
     * @method resetNewMilestone
     * @public
     */
    @action resetNewMilestone() {
        let _self = this;

        let newMilestone = _self.get('store').createRecord('milestone', {
            startDate: dates.format(dates.now(), 'YYYY-MM-DD'),
            endDate: dates.format(dates.now(), 'YYYY-MM-DD'),
        });

        _self.set('newMilestone', newMilestone);
    }
    
    /**
     * Gets the warning message for deleting a project member
     * @type {SafeString}
     * @readonly
     * @returns {SafeString} A localized HTML-safe string containing the delete warning message with the selected user's name
     */
    get deleteMemberWarning() {
        return this.intl.t("views.app.project.detail.membership.deleteWarning", { user: this.selectedUser.name, htmlSafe: true });
    }

    /**
     * Scrolls to and highlights the milestone targeted by s_id, once its row is rendered.
     *
     * @method highlightTargetMilestone
     * @public
     */
    highlightTargetMilestone() {
        if (!this.s_id || this.isDestroying || this.isDestroyed) {
            return;
        }
        let el = document.querySelector(`.project-milestones-section [data-milestone-id="${this.s_id}"]`);
        if (el) {
            this.scrollAndHighlight(el, true, {
                spread: '0.9rem',
                blur: '0.4rem'
            });
        }
    }
}
