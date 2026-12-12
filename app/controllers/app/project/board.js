/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { computed, action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import {inject as controller } from '@ember/controller';
import { service } from '@ember/service';
import ProjectRelated from "prometheus/controllers/prometheus/projectrelated";
import { peekOrPush, insertAtIfMissing } from 'prometheus/utils/live/collection';
import { applyIssueAssigneeChange } from 'prometheus/utils/live/assignee';
import { refreshView } from 'prometheus/utils/live/reload';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';

import { objectAt } from 'prometheus/utils/array/object-at';
import { loadCollapsedLanes } from 'prometheus/utils/board/collapsed-lanes';
import { issueCreateSection } from 'prometheus/utils/issue/create-metadata';
import { pushRecords, removeRecord } from 'prometheus/utils/array/record-list';
import { loadRowsChoice, saveRowsChoice, validRowsChoice } from 'prometheus/utils/board/rows-choice';
import { dropChanges, readDropTarget } from 'prometheus/utils/board/drop-changes';
const SAVED_SEARCH_MESSAGES = 'views.app.issue.list.savedsearch';

/**
 * Board controller: kanban columns plus Hermes live handlers for status,
 * assignee, milestone, and issue-created events on the tracked project.
 *
 * @class AppProjectBoardController
 * @namespace Prometheus.Controllers
 * @module App.Project
 * @extends Prometheus
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class AppProjectBoardController extends ProjectRelated {
    /**
     * Toasts service, shows the messages to the user
     *
     * @property toasts
     * @type Service
     * @private
     */
    @service toasts;


    /**
     * Hermes socket client used to register board live events.
     *
     * @property hermes
     * @type Ember.Service
     * @for AppProjectBoardController
     * @private
     */
    @service hermes;

    /**
     * Reload prompt shown when a live event cannot be applied in place.
     *
     * @property liveReloadPrompt
     * @type Ember.Service
     * @for AppProjectBoardController
     * @private
     */
    @service liveReloadPrompt;

    /**
     * Sends issues opened from elsewhere (notifications) to the board's quick view.
     *
     * @property issuePreview
     * @type Ember.Service
     * @for AppProjectBoardController
     * @private
     */
    @service issuePreview;

    /**
     * Creates and updates the saved searches of the issues.
     *
     * @property savedSearch
     * @type Ember.Service
     * @for AppProjectBoardController
     * @private
     */
    @service savedSearch;

    /**
     * Disposer returned by issuePreview.register() for this screen.
     *
     * @property issuePreviewDisposer
     * @type Function
     * @for AppProjectBoardController
     * @private
     */
    issuePreviewDisposer = null;

    /**
     * Disposer returned by hermes.register() for this screen.
     *
     * @property hermesDisposer
     * @type Function|null
     * @for AppProjectBoardController
     * @private
     */
    hermesDisposer = null;

    /**
     * This object holds all of the information that we need to create our schema and also need to 
     * render the template (in future).
     * @property metadata
     * @type Object
     * @for AppProjectBoardController
     * @protected
     */
    metadata = {
        sections: [
            issueCreateSection(this.intl),
            {
                name: "milestoneCreate",
                fields: [
                    {
                        name: "name",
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
                    },
                    {
                        name: "startDate",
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
                    },
                    {
                        name: "endDate",
                        validations: {
                            default: {
                                type: "string",
                                rules: [
                                    {
                                        name: "required"
                                    },
                                    {
                                        name: "test",
                                        value: [
                                            'end-date-greater-than-start-date',
                                            this.intl.t(
                                                'views.app.milestone.create.validations.endDateGreaterThanStartDate'
                                            ),
                                            function(value) {
                                                const endDate = new Date(value);
                                                const startDate = new Date(this.parent.startDate);
                                                return endDate > startDate;
                                            }
                                        ]
                                    }
                                ]
                            }
                        }
                    },
                    {
                        name: "milestoneType",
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
                    },
                    {
                        name: "status",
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
    };

    /**
     * The project controller
     *
     * @property projectController
     * @type Ember.Service
     * @for AppProjectBoardController
     */
    @controller('app.project') projectController;

    /**
     * This function is called on the initialization of the controller. In this function
     * we're calling setupSchema method in order to generate schema, by analyzing metadata
     * defined in the controller, that will be used to validate the form of the template.
     *
     * @method constructor
     * @public
     */    
    constructor() {
        super(...arguments);
        this.setupSchema();
    }

    /**
     * These are the query params that the controller supports.
     *
     * @property queryParams
     * @type Array
     * @for Board
     */
    queryParams = ['query', 'searchId', 'milestone', 'issue', 'rows'];

    /**
     * These are the issues statues
     *
     * @property statuses
     * @type Array
     * @for Board
     * @public
     */
    statusClass = {
        new: 'box-info',
        in_progress: 'box-primary',
        in_review: 'box-info',
        done: 'box-success',
        feedback: 'box-warning',
        pending: 'box-danger',
        deferred: ''
    };

    /**
     * These are the issues statues
     *
     * @property statuses
     * @type Array
     * @for Board
     * @public
     */
    originalIssues = null;


    /**
     * This is the query that is used to filter the issues.
     *
     * @property query
     * @type String
     * @for Board
     */
    @tracked query = '';

    /**
     * This is the ID of the selected saved search.
     *
     * @property searchId
     * @type String
     * @for Board
     */
    @tracked searchId = null;

    /**
     * The open milestone tab: the milestone id, or `backlog` for the Backlog tab. Null opens the
     * first tab.
     *
     * @property milestone
     * @type String
     * @for Board
     */
    @tracked milestone = null;

    /**
     * The issue number open in the quick view, or null. Each open adds a history entry, so Back
     * closes the quick view.
     *
     * @property issue
     * @type String
     * @for Board
     */
    @tracked _issue = null;

    get issue() {
        return this._issue;
    }

    /**
     * Setting the param (a URL change such as Back or Forward, or our own write) makes the quick
     * view follow it. This replaces a route `queryParamsDidChange` override, which would replace
     * Ember's own handler and stop `refreshModel` from firing for the other params.
     */
    set issue(value) {
        let changed = this._issue !== value;
        this._issue = value;
        if (changed) {
            this.syncIssueFromUrl(value);
        }
    }

    /**
     * The ezSearch schema of the issues, loaded by the route
     *
     * @property querySchema
     * @type Object
     * @for Board
     */
    @tracked querySchema = null;

    /**
     * The open blockers of the board's issues, `{ for(issueId) }`; null until loaded.
     *
     * @property blockers
     * @type Object
     */
    @tracked blockers = null;

    /**
     * The saved searches of the user for the issues, loaded by the route; always replaced, never mutated
     *
     * @property savedsearches
     * @type Array
     * @for Board
     */
    @tracked savedsearches = [];

    /**
     * The unsaved record the save dialog names
     *
     * @property newSavedsearch
     * @type Object
     * @for Board
     */
    @tracked newSavedsearch = null;

    /**
     * Whether the save search dialog is open
     *
     * @property saveSearchDialog
     * @type Boolean
     * @for Board
     */
    @tracked saveSearchDialog = false;

    /**
     * Whether the create milestone dialog is open; the page head button sets it and the task board shows the dialog.
     *
     * @property createMilestoneOpen
     * @type Boolean
     * @for AppProjectBoardController
     * @public
     */
    @tracked createMilestoneOpen = false;

    /**
     * Opens the create milestone dialog.
     *
     * @method openCreateMilestone
     * @public
     */
    @action
    openCreateMilestone() {
        this.createMilestoneOpen = true;
    }

    /**
     * Closes the create milestone dialog.
     *
     * @method closeCreateMilestone
     * @public
     */
    @action
    closeCreateMilestone() {
        this.createMilestoneOpen = false;
    }

    /**
     * The query the save dialog shows
     *
     * @property saveSearchQuery
     * @type String
     * @for Board
     */
    @tracked saveSearchQuery = '';

    /**
     * The saved searches in the shape <EzSearchCompact> expects
     *
     * @property ezSavedSearches
     * @type Array
     * @for Board
     */
    get ezSavedSearches() {
        return this.savedsearches.map(search => ({
            id: search.get('id'),
            name: search.get('name'),
            query: search.get('searchquery')
        }));
    }

    /**
     * The currently selected issue for displaying in the sidebar
     *
     * @property selectedIssue
     * @type Object
     * @for Board
     */
    @tracked selectedIssue = null;

    /**
     * These are the actions supported by the Project Board View
     *
     * @property actions
     * @type Object
     * @for Board
     * @public
     */

    /**
     * This action is used to help navigate a user to the detail view of an issue
     *
     * @method openIssue
     * @param App.Model.Issue issue The issue the user wants to navigate to
     * @public void
     */
    @action openIssue(issue) {
        Logger.debug("AppProjectBoardController::openIssue");
        this.router.transitionTo('app.project.issue.page', issue.issueNumber);
        Logger.debug("-AppProjectBoardController::openIssue");
    }

    /**
     * The field the board groups its cards into rows by: none, assignee, type or priority. The Rows picker
     * sets it and keeps it in the URL (`rows`); without the param the project's last choice is used.
     *
     * @property rowsBy
     * @type String
     * @public
     */
    get rowsBy() {
        if (this.rows) {
            return validRowsChoice(this.rows);
        }
        return loadRowsChoice(this.trackedProject.getProjectId());
    }

    set rowsBy(value) {
        this.rows = validRowsChoice(value);
    }

    /**
     * The `rows` URL param: the rows field of the board, null until one is picked
     *
     * @property rows
     * @type String|null
     * @public
     */
    @tracked rows = null;

    /**
     * Groups the board into rows by the picked field and remembers the choice for the project
     *
     * @method pickRowsBy
     * @param {String} value none, assignee, type or priority
     * @public
     */
    @action pickRowsBy(value) {
        this.rowsBy = value;
        saveRowsChoice(this.trackedProject.getProjectId(), value);
    }

    /**
     * True while a dropped card is being saved; a second drop meanwhile is ignored
     *
     * @property isDropSaving
     * @type Boolean
     * @public
     */
    @tracked isDropSaving = false;

    /**
     * A card was dropped on another board cell: saves the cell's status (when the column changed) and the row's
     * assignee, type or priority (when the row changed) in one request. A failed save rolls the issue back (its
     * card goes back to its cell) and shows an error toast.
     *
     * The caller has put the card back in its cell: the issue's fields decide where it renders. Returns false at
     * once when the drop is ignored (a drop is still saving, the issue is not on the board or nothing changes);
     * otherwise a promise of whether it saved.
     *
     * @method updateIssue
     * @param {HTMLElement} issueEl The issue element that is dragged
     * @param {HTMLElement} elTo The cell the issue is dropped on
     * @param {HTMLElement} elFrom The cell the issue is dragged from
     * @returns {false|Promise<Boolean>}
     * @public
     */
    @action updateIssue(issueEl, elTo, elFrom) {
        Logger.debug("AppProjectBoardController::updateIssue");
        if (this.isDropSaving) {
            return false;
        }
        let laneMilestoneId = elTo.getAttribute('data-field-milestone-id');
        let issueId = issueEl.getAttribute('data-field-issue-id');
        let issueMilestoneId = issueEl.getAttribute('data-field-issue-milestone');

        (issueMilestoneId == "") && (issueMilestoneId = null);
        (laneMilestoneId == "" || laneMilestoneId === "backlog") && (laneMilestoneId = null);

        let milestone = this.findMilestoneById(issueMilestoneId);
        let issue = milestone?.issues?.find((item) => item.id === issueId)
            || this.findIssueAcrossMilestones(issueId)
            || this.store.peekRecord('issue', issueId);
        let targetMilestone = this.findMilestoneById(laneMilestoneId);

        if (!issue || !targetMilestone) {
            Logger.error('AppProjectBoardController::updateIssue - missing issue or target milestone');
            return false;
        }

        let changes = dropChanges(issue, readDropTarget(elTo));
        if (this.findMilestoneOfIssue(issue) !== targetMilestone) {
            changes.milestoneId = laneMilestoneId;
        }
        if (Object.keys(changes).length === 0) {
            return false;
        }

        this.isDropSaving = true;
        return this.saveIssueChanges(issue, changes, { notifySuccess: false })
            .then((saved) => {
                saved && this.postUpdateProcessing(issueId, elTo, elFrom);
                return saved;
            })
            .finally(() => {
                this.isDropSaving = false;
            });
    }

    /**
     * Applies changes to an issue and saves it once. A failed save rolls the issue's fields and the milestone
     * lists back and shows an error toast.
     *
     * @method saveIssueChanges
     * @param {Object} issue
     * @param {Object} changes Only the changed fields: statusId and status, assignee, typeId, priority, milestoneId
     * @param {Object} [options] `notifySuccess` (default true) shows the updated toast
     * @returns {Promise<Boolean>} false when the save failed
     * @private
     */
    async saveIssueChanges(issue, changes, { notifySuccess = true } = {}) {
        let fromMilestone = this.findMilestoneOfIssue(issue);
        let targetMilestone = fromMilestone;

        if ('milestoneId' in changes) {
            let milestoneId = changes.milestoneId || null;
            targetMilestone = this.findMilestoneById(milestoneId);
            if (!targetMilestone) {
                Logger.error('AppProjectBoardController::saveIssueChanges - missing target milestone');
                return false;
            }
            this.moveIssueBetweenMilestones(issue, fromMilestone, targetMilestone);
            issue.set('milestoneId', milestoneId);
        }
        if ('statusId' in changes) {
            issue.set('status', changes.status);
            issue.set('statusId', changes.statusId);
        }
        if ('priority' in changes) {
            issue.set('priority', changes.priority);
        }
        let previousRelations = this.applyRelatedChanges(issue, changes);

        try {
            await issue.save();
        } catch {
            issue.rollbackAttributes();
            Object.entries(previousRelations).forEach(([key, value]) => issue.set(key, value));
            if (targetMilestone && targetMilestone !== fromMilestone) {
                this.moveIssueBetweenMilestones(issue, targetMilestone, fromMilestone);
            }
            this.notify('error', this.intl.t('views.app.board.move.failed', { number: issue.issueNumber }));
            return false;
        }
        if (notifySuccess) {
            this.notify('success', this.intl.t('views.app.issue.updated', { issueNumber: issue.issueNumber, name: issue.subject }));
        }
        return true;
    }

    /**
     * Sets the assignee and type ids from the changes, and their records (the card's avatar and type tag) when
     * they are loaded.
     *
     * @method applyRelatedChanges
     * @param {Object} issue
     * @param {Object} changes
     * @returns {Object} The relations' previous records by name, to restore after a failed save
     * @private
     */
    applyRelatedChanges(issue, changes) {
        let previous = {};
        [['assignee', 'assignedTo', 'user'], ['typeId', 'issuetype', 'issuetype']].forEach(([key, relation, modelName]) => {
            if (!(key in changes)) {
                return;
            }
            issue.set(key, changes[key]);
            if (typeof issue.belongsTo === 'function') {
                previous[relation] = issue.belongsTo(relation).value();
                issue.set(relation, changes[key] ? this.store.peekRecord(modelName, changes[key]) : null);
            }
        });
        return previous;
    }

    /**
     * Moves an issue from one milestone's issue list to another's. Lists only; the issue is not saved.
     *
     * @method moveIssueBetweenMilestones
     * @param {Object} issue The issue to move
     * @param {Object|null} fromMilestone The milestone the issue is listed in
     * @param {Object} targetMilestone The milestone to list it in
     * @private
     */
    moveIssueBetweenMilestones(issue, fromMilestone, targetMilestone) {
        if (fromMilestone && fromMilestone !== targetMilestone) {
            removeRecord(fromMilestone.issues, issue);
        }
        if (!targetMilestone.issues.includes(issue)) {
            pushRecords(targetMilestone.issues, [issue]);
        }
    }

    /**
     * Applies the Move modal's changes to an issue and saves it once. Resolving closes the modal; a failed
     * save rolls the issue and the milestone lists back and keeps the modal open.
     *
     * @method moveIssue
     * @param {Object} issue The issue being moved
     * @param {Object} changes Only the changed fields: statusId and status, assignee, typeId, priority, milestoneId
     * @returns {Promise<Boolean>} false when the save failed
     * @public
     */
    @action moveIssue(issue, changes) {
        Logger.debug("AppProjectBoardController::moveIssue");
        return this.saveIssueChanges(issue, changes);
    }

    /**
     * Resolves a milestone from the board list. Empty / null / "backlog" maps to the backlog tab.
     *
     * @method findMilestoneById
     * @param {String|null} milestoneId
     * @returns {Object|null}
     * @private
     */
    findMilestoneById(milestoneId) {
        if (milestoneId == null || milestoneId === '' || milestoneId === 'backlog') {
            return this.milestones.find((item) => item.milestoneType === 'backlog')
                || this.milestones.find((item) => item.id === null);
        }
        return this.milestones.find((item) => item.id === milestoneId);
    }

    /**
     * The milestone whose board list holds the issue, else the one its milestoneId names
     *
     * @method findMilestoneOfIssue
     * @param {Object} issue
     * @returns {Object|null}
     * @private
     */
    findMilestoneOfIssue(issue) {
        return (this.milestones || []).find((milestone) => milestone.issues?.includes(issue))
            || this.findMilestoneById(issue.milestoneId);
    }

    /**
     * Finds an issue across all milestone issue lists on the board.
     *
     * @method findIssueAcrossMilestones
     * @param {String} issueId
     * @returns {Object|null}
     * @private
     */
    findIssueAcrossMilestones(issueId) {
        for (let milestone of this.milestones || []) {
            let issue = milestone.issues?.find((item) => item.id === issueId);
            if (issue) {
                return issue;
            }
        }
        return null;
    }

    /**
     * Registers the board's Hermes intents for the tracked project.
     *
     * @method registerHermesIntents
     * @param {String} projectId Tracked project id
     * @returns {void}
     * @public
     */
    registerHermesIntents(projectId) {
        this.unregisterHermesIntents();
        if (!projectId) {
            return;
        }
        this.hermesDisposer = this.hermes.register(this, projectId, {
            'issue.status.changed': this.handleIssueStatusChanged.bind(this),
            'issue.assignee.changed': this.handleIssueAssigneeChanged.bind(this),
            'milestone.created': this.handleMilestoneCreated.bind(this),
            'milestone.completed': this.handleMilestoneCompleted.bind(this),
            'issue.created': this.handleIssueCreated.bind(this)
        });
    }

    /**
     * Disposes the board's Hermes registration and clears the reload prompt.
     *
     * @method unregisterHermesIntents
     * @returns {void}
     * @public
     */
    unregisterHermesIntents() {
        this.hermesDisposer?.();
        this.hermesDisposer = null;
        this.liveReloadPrompt.clear(this);
    }

    /**
     * Registers the board as the issue preview target: an issue in a lane on
     * screen opens in the board's quick view.
     *
     * @method registerIssuePreview
     * @returns {void}
     * @public
     */
    registerIssuePreview() {
        this.unregisterIssuePreview();
        this.issuePreviewDisposer = this.issuePreview.register(this, {
            hasIssue: (issueId) => Boolean(this.findIssueAcrossMilestones(issueId)),
            open: (issueId) => this.selectIssue(this.findIssueAcrossMilestones(issueId))
        });
    }

    /**
     * Disposes the board's issue preview registration.
     *
     * @method unregisterIssuePreview
     * @returns {void}
     * @public
     */
    unregisterIssuePreview() {
        this.issuePreviewDisposer?.();
        this.issuePreviewDisposer = null;
    }

    /**
     * Applies issue.status.changed onto the matching board issue.
     *
     * @method handleIssueStatusChanged
     * @param {Object} envelope Domain-event envelope
     * @returns {void}
     * @public
     */
    handleIssueStatusChanged(envelope) {
        let issue = this.findIssueAcrossMilestones(envelope.resource.id)
            || this.store.peekRecord('issue', envelope.resource.id);
        if (!issue) {
            return;
        }
        let changes = envelope.changes || {};
        ['status', 'statusId', 'milestoneId'].forEach((key) => {
            if (key in changes && issue.get(key) !== changes[key]) {
                issue.set(key, changes[key]);
            }
        });
        this.applyRemoteIssueLaneMove(envelope);
    }

    /**
     * Applies issue.assignee.changed onto the matching board issue.
     *
     * @method handleIssueAssigneeChanged
     * @param {Object} envelope Domain-event envelope
     * @returns {void}
     * @public
     */
    handleIssueAssigneeChanged(envelope) {
        let issue = this.findIssueAcrossMilestones(envelope.resource.id)
            || this.store.peekRecord('issue', envelope.resource.id);
        applyIssueAssigneeChange(this.store, issue, envelope);
    }

    /**
     * Inserts a newly created milestone ahead of the backlog lane.
     *
     * @method handleMilestoneCreated
     * @param {Object} envelope Domain-event envelope
     * @returns {void}
     * @public
     */
    handleMilestoneCreated(envelope) {
        if (envelope?.actorId && envelope.actorId === this.currentUser.user?.id) {
            return;
        }
        let milestone = peekOrPush(
            this.store,
            'milestone',
            envelope.resource.id,
            envelope.changes
        );
        if (!milestone) {
            return;
        }
        let backlog = this.milestones.find((item) => item.milestoneType === 'backlog');
        let index = backlog ? this.milestones.indexOf(backlog) : this.milestones.length;
        insertAtIfMissing(this.milestones, milestone, index);
    }

    /**
     * Removes a completed milestone from the board.
     *
     * @method handleMilestoneCompleted
     * @param {Object} envelope Domain-event envelope
     * @returns {void}
     * @public
     */
    handleMilestoneCompleted(envelope) {
        let milestone = this.milestones?.find((item) => item.id === envelope.resource.id);
        if (milestone) {
            this.set('milestones', this.milestones.filter((item) => item !== milestone));
            this.syncActiveMilestone();
        }
    }

    /**
     * Prompts a reload when a new issue cannot be placed without a refresh.
     * Skips the prompt for the creating user (local echo can beat noteLocalWrite).
     *
     * @method handleIssueCreated
     * @param {Object} envelope Domain-event envelope
     * @returns {void}
     * @public
     */
    handleIssueCreated(envelope) {
        if (envelope?.actorId && envelope.actorId === this.currentUser.user?.id) {
            Logger.debug('AppProjectBoardController::handleIssueCreated - suppressed self-origin reload prompt');
            return;
        }
        this.liveReloadPrompt.show(this, () => refreshView(this.router));
    }

    /**
     * Removes an issue from every milestone issue list on the board.
     *
     * @method removeIssueFromBoard
     * @param {String} issueId
     * @private
     */
    removeIssueFromBoard(issueId) {
        for (let milestone of this.milestones || []) {
            let issue = milestone.issues?.find((item) => item.id === issueId);
            if (issue) {
                removeRecord(milestone.issues, issue);
            }
        }
    }

    /**
     * Moves a remotely updated issue between milestone lanes and shows a toast.
     *
     * @method applyRemoteIssueLaneMove
     * @param {Object} payload
     * @public
     */
    applyRemoteIssueLaneMove(payload) {
        let issueId = payload.resource?.id || payload.id;
        let issue = this.findIssueAcrossMilestones(issueId)
            || this.store.peekRecord('issue', issueId);

        if (!issue) {
            Logger.warn('AppProjectBoardController::applyRemoteIssueLaneMove - issue not on board', payload);
            return;
        }

        let milestoneId = issue.get('milestoneId');
        (milestoneId == "" || milestoneId === "backlog") && (milestoneId = null);

        let targetMilestone = this.findMilestoneById(milestoneId);
        if (!targetMilestone) {
            Logger.warn('AppProjectBoardController::applyRemoteIssueLaneMove - missing target milestone', payload);
            return;
        }

        for (let milestone of this.milestones || []) {
            if (milestone !== targetMilestone && milestone.issues?.includes(issue)) {
                removeRecord(milestone.issues, issue);
            }
        }
        if (!targetMilestone.issues.includes(issue)) {
            pushRecords(targetMilestone.issues, [issue]);
        }

        if (payload.actorId && payload.actorId === this.currentUser.user?.id) {
            return;
        }

        let issueNumber = payload.meta?.issueNumber || issue.get('issueNumber');
        let actorName = payload.meta?.actorName || 'Someone';
        let status = issueStatusLabel(this.intl, issue.get('status'));

        this.toasts.show({ kind: 'info', text: `#${issueNumber} moved to ${status} by ${actorName}` });
    }

    /**
     * This function is used in order to check whether the two milestone containers, from which our issue
     * item is dragged and dropped, are same or not. If these two milestone containers are same,
     * then we should have to only adjust the height of one parent container only. And if
     * they are not same, meaning that the item is dragged from one milestone box
     * and dropped into some other milestone box, then we should have to adjust/recalculate the height
     * of both milestone containers. All of the re adjusting
     * of heights is done by the callback 'reRenderViewCb'.
     * @method postUpdateProcessing
     * @param {String} issueId Id of updated issue
     * @param {HTMLElement} elTo Lane from which issue is dragged
     * @param {HTMLElement} elFrom Lane on which issue is dropped
     * @public
     */
    postUpdateProcessing(issueId, elTo, elFrom) {
        Logger.debug("AppProjectBoardController::postUpdateProcessing");
        let milestoneEls = [];
        let milestoneEl1 = elTo.closest('.task-board__lanes');
        let milestoneEl2 = elFrom.closest('.task-board__lanes');
        (milestoneEl1 !== milestoneEl2) && (milestoneEls.push(milestoneEl1));
        milestoneEls.push(milestoneEl2);
        Logger.debug("-AppProjectBoardController::postUpdateProcessing");
    }

    /**
     * This is the list of issue statuses related to the current project, one board column each,
     * in the order configured in Settings.
     *
     * @property statuses
     * @returns array
     * @method get
     * @public
     */
    get statuses() {
        return [...(this.issueStatuses || [])].sort((a, b) => a.sortOrder - b.sortOrder);
    }

    /**
     * This function firstly filter issues based on statuses. Then those filtered issues are sorted based on there priorities, higher
     * priority issue will be on start and low will be on last. After sorting, issues are pushed into there respective milestones.
     *
     * @property milestoneList
     * @returns array
     * @method get
     * @public
     */
    @computed('milestones.issues', 'issueStatuses.@each.sortOrder')
    get milestoneList() {
        let statusList = this.statuses.map((status) => status.name);

        // No statuses loaded: leave the issues alone, clearing them here would lose them for good.
        if (statusList.length === 0) {
            return this.milestones;
        }

        let priorities = {
            low: 1,
            medium: 2,
            high: 3,
            critical: 4,
            blocker: 5
        }

        this.milestones.forEach((milestone) => {
            //copy the milestone issues
            let issues = milestone.issues.slice();
            let sorted = [];

            statusList.forEach(status => {
                //filter issues based on status
                let issuesByStatus = issues.filter(issue => issue.status == status);

                //first add a priority by number to an issue
                issuesByStatus.forEach(issue => {
                    issue['priorityNumber'] = priorities[issue['priority']];
                });

                //now sort issues of each status based on priorities
                issuesByStatus.sort((a, b) => b.priorityNumber - a.priorityNumber);

                sorted.push(...issuesByStatus);
            });

            //replace the milestone issues with the sorted ones
            milestone.issues.splice(0, milestone.issues.length, ...sorted);
        });
        return this.milestones;
    }

    /**
     * Opens a milestone tab: puts it in the milestone query param
     *
     * @method changeMilestone
     * @param {String} milestoneId The milestone id, or `backlog`
     * @public
     */
    @action changeMilestone(milestoneId) {
        this.milestone = milestoneId || null;
    }

    /**
     * Drops the milestone query param when that milestone isn't on the board (completed, deleted or
     * filtered out), so the board opens the first tab and the URL says so.
     *
     * @method syncActiveMilestone
     * @public
     */
    syncActiveMilestone() {
        if (!this.milestone) {
            return;
        }
        let key = String(this.milestone);
        let onBoard = (this.milestones || []).some((item) => (item.id ? String(item.id) : 'backlog') === key);
        if (!onBoard) {
            this.milestone = null;
        }
    }

    /**
     * Runs a query from ezSearch; the route reloads the lanes for it
     *
     * @method applyQuery
     * @param {String} query The Gaia query, empty for none
     * @public
     */
    @action applyQuery(query) {
        this.query = query || null;
    }

    /**
     * Marks a saved search as the active one, or clears the mark
     *
     * @method selectSavedSearch
     * @param {Object|null} search The picked item or null
     * @public
     */
    @action selectSavedSearch(search) {
        this.searchId = search ? String(search.id) : null;
    }

    /**
     * Opens the save dialog for the query ezSearch hands over
     *
     * @method showEzSaveSearchDialog
     * @param {String} query
     * @public
     */
    @action showEzSaveSearchDialog(query) {
        this.saveSearchQuery = query;
        this.saveSearchDialog = true;
    }

    /**
     * Closes the save dialog
     *
     * @method removeSaveSearchDialog
     * @public
     */
    @action removeSaveSearchDialog() {
        this.saveSearchDialog = false;
    }

    /**
     * Saves the query of the dialog as a saved search of the issues of the project
     *
     * @method saveEzSearch
     * @returns {Promise}
     * @public
     */
    @action async saveEzSearch() {
        let query = this.saveSearchQuery;
        if (!query) {
            this.notify('error', this.intl.t(`${SAVED_SEARCH_MESSAGES}.missing`));
            this.removeSaveSearchDialog();
            return;
        }
        try {
            let data = await this.savedSearch.create(this.newSavedsearch, {
                relatedTo: 'issue',
                query,
                projectId: this.trackedProject.getProjectId()
            });
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.savedsearches = [...this.savedsearches, data];
            this.newSavedsearch = this.store.createRecord('savedsearch');
            this.notify('success', this.intl.t(`${SAVED_SEARCH_MESSAGES}.added`, { name: data.get('name') }));
        } catch (error) {
            this.errorManager.handleError(error, { moduleName: 'savedsearch' });
        }
        if (!this.isDestroying && !this.isDestroyed) {
            this.removeSaveSearchDialog();
        }
    }

    /**
     * Replaces the query of a saved search with the one ezSearch hands over
     *
     * @method updateEzSavedSearch
     * @param {Object} search The saved search item
     * @param {String} query
     * @returns {Promise}
     * @public
     */
    @action async updateEzSavedSearch(search, query) {
        let record = this.savedsearches.find(item => String(item.get('id')) === String(search.id));
        if (!record) {
            return;
        }
        try {
            await this.savedSearch.update(record, query);
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.savedsearches = [...this.savedsearches];
            this.notify('success', this.intl.t(`${SAVED_SEARCH_MESSAGES}.updated`, { name: record.get('name') }));
        } catch (error) {
            record.rollbackAttributes();
            this.errorManager.handleError(error, { moduleName: 'savedsearch' });
        }
    }

    /**
     * Posts a message to the user
     *
     * @method notify
     * @param {String} type
     * @param {String|Object} message
     * @private
     */
    notify(type, message) {
        this.toasts.show({ kind: type, text: message });
    }

    /**
     * This action is used to open an issue in the quick view
     *
     * @method selectIssue
     * @param {Object} issue The issue to select
     * @public
     */
    @action selectIssue(issue) {
        Logger.debug("AppProjectBoardController::selectIssue");
        this.selectedIssue = issue;
        this.issue = String(issue.issueNumber);
        Logger.debug("-AppProjectBoardController::selectIssue");
    }

    /**
     * Makes the quick view match the issue query param: opens the issue, or closes the quick view
     * when the param is empty. An issue that isn't in the project drops the param.
     *
     * @method syncIssueFromUrl
     * @param {String|null} number The issue number from the URL
     * @public
     */
    async syncIssueFromUrl(number) {
        if (!number) {
            if (this.selectedIssue) {
                this.closeIssueDetails();
            }
            return;
        }
        let key = String(number);
        if (this.selectedIssue && String(this.selectedIssue.issueNumber) === key) {
            return;
        }
        let issue = await this.findIssueByNumber(key);
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        if (String(this.issue) !== key) {
            return;
        }
        if (!issue) {
            this.issue = null;
            return;
        }
        await this.selectIssue(issue);
    }

    /**
     * Finds an issue by number: the board card when it is loaded, otherwise the project's issue.
     *
     * @method findIssueByNumber
     * @param {String} number The issue number
     * @return {Object|null}
     * @public
     */
    async findIssueByNumber(number) {
        for (let milestone of this.milestones || []) {
            let card = (milestone.issues || []).find((item) => String(item.issueNumber) === number);
            if (card) {
                return card;
            }
        }
        if (!/^\d+$/.test(number)) {
            return null;
        }
        try {
            let result = await this.store.query('issue', {
                query: `((Issue.issueNumber : ${number}) AND (Issue.projectId : ${this.trackedProject.getProjectId()}))`,
                limit: 1,
            });
            return objectAt(result, 0) || null;
        } catch (error) {
            Logger.error("AppProjectBoardController::findIssueByNumber - Error:", error);
            return null;
        }
    }

    /**
     * This action is used to close the quick view
     *
     * @method closeIssueDetails
     * @public
     */
    @action closeIssueDetails() {
        Logger.debug("AppProjectBoardController::closeIssueDetails");
        this.selectedIssue = null;
        this.issue = null;
        Logger.debug("-AppProjectBoardController::closeIssueDetails");
    }

    /**
     * The ids of the board's cards in lane order (top to bottom, lane by lane, collapsed lanes skipped), for the
     * quick view's previous and next.
     *
     * @property quickViewOrder
     * @type Array<String>
     * @public
     */
    get quickViewOrder() {
        // read so the order recomputes when a lane is collapsed or expanded
        this.lanesRevision;
        let milestone = (this.milestoneList || []).find((item) => (item.id ? String(item.id) : 'backlog') === String(this.milestone ?? ''))
            || objectAt(this.milestoneList || [], 0);
        let collapsed = loadCollapsedLanes(this.trackedProject.getProjectId());
        let issues = (milestone?.issues || []).slice().sort((a, b) => new Date(b.dateModified) - new Date(a.dateModified));
        let order = [];
        (this.statuses || []).forEach((status) => {
            if (collapsed.includes(status.name)) {
                return;
            }
            issues.filter((issue) => issue.status === status.name).forEach((issue) => order.push(String(issue.id)));
        });
        return order;
    }

    /**
     * Bumped when a lane is collapsed or expanded, so quickViewOrder recomputes (collapsed lanes live in storage)
     *
     * @property lanesRevision
     * @type Number
     * @protected
     */
    @tracked lanesRevision = 0;

    /**
     * A lane was collapsed or expanded
     *
     * @method lanesChanged
     * @public
     */
    @action lanesChanged() {
        this.lanesRevision += 1;
    }

    /**
     * The quick view's previous / next: opens that card's issue
     *
     * @method navigateQuickView
     * @param {String} issueId
     * @public
     */
    @action navigateQuickView(issueId) {
        let issue = this.findIssueAcrossMilestones(issueId);
        if (issue) {
            this.selectIssue(issue);
        }
    }

    /**
     * True when the project has no milestone and no backlog issue yet
     *
     * @property hasNothingToPlan
     * @type Boolean
     * @public
     */
    get hasNothingToPlan() {
        let list = this.milestoneList || [];
        return list.every((milestone) => !milestone.id && !(milestone.issues?.length));
    }

    /**
     * This action is used to mark a milestone as complete by setting its status to 'done' and removing it from the milestones list.
     *
     * @method markMilestoneAsComplete
     * @param {Object} milestone The milestone to mark as complete
     * @public
     */
    @action async markMilestoneAsComplete(milestone) {
        Logger.debug("AppProjectBoardController::markMilestoneAsComplete");
        let messenger = this.toasts.show({ kind: 'success', text: this.intl.t('views.app.board.milestone.markComplete.markingComplete', {
                milestoneName: milestone.name
            }), duration: 0 });
        try {
            milestone.set('status', 'completed');
            await milestone.save();
            this.set('milestones', this.milestones.filter((item) => item !== milestone));
            messenger.update({ kind: 'success', text: this.intl.t('views.app.board.milestone.markComplete.success', {
                    milestoneName: milestone.name
                }) });
            Logger.debug("-AppProjectBoardController::markMilestoneAsComplete");
        } catch (error) {
            Logger.error("AppProjectBoardController::markMilestoneAsComplete - Error:", error);
            messenger.update({ kind: 'error', text: this.intl.t('views.app.board.milestone.markComplete.error') });
            
            this.errorManager.handleError(error, {
                moduleName: 'milestone'
            });
        }
    }

    /**
     * This function is used to calculate the progress percentage for the given milestone.
     * 
     * @param {Prometheus.Models.Milestone} milestone 
     * @returns 
     */
    @action getMilestoneProgress(milestone) {
        let totalIssues = milestone.issues.length;
		if (totalIssues === 0) return 0;
		
		let completed = this.getCompletedIssuesCount(milestone);
		return Math.round((completed / totalIssues) * 100);
    }

    /**
     * This function returns the completed issues count for the given milestone.
     * 
     * @param {Prometheus.Models.Milestone} milestone 
     * @returns 
     */
    @action getCompletedIssuesCount(milestone) {
		let closed = 0;
		closed += milestone.issues.filter((item) => item.status === 'done').length;
		closed += milestone.issues.filter((item) => item.status === 'complete').length;
		closed += milestone.issues.filter((item) => item.status === 'closed').length;
		closed += milestone.issues.filter((item) => item.status === 'deferred').length;
		return closed;
    }
}