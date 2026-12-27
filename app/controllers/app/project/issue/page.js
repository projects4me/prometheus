/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusController from "prometheus/controllers/prometheus";
import { inject as controller } from '@ember/controller';
import { service } from '@ember/service';
import { set } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';
import { postToast } from 'prometheus/utils/ui/post-toast';
import { pushIfMissing, removeById } from 'prometheus/utils/live/collection';
import { applyIssueAssigneeChange } from 'prometheus/utils/live/assignee';
import { isOpenIssueEvent, isIssueRoomEvent, resolveStatusName, findOrLoad } from 'prometheus/utils/live/issue';
import { toArray } from 'prometheus/utils/array/to-array';
import { objectAt } from 'prometheus/utils/array/object-at';
import AsyncResource from 'prometheus/utils/state/async-resource';
import { issuePageQuery } from 'prometheus/utils/issue/page-query';
import { groupActivitiesByDay } from 'prometheus/utils/issue/group-activities';
import { resolveFinishedRun, isRunOnIssue, RUN_FAILED } from 'prometheus/utils/live/workflow-run';
import { isOpenStatus } from 'prometheus/utils/workflow/run-timeline';

/**
 * This controller is used to manage the issues detail/page view
 *
 * @class AppProjectIssuePageController
 * @namespace Prometheus.Controllers
 * @module App.Project.Issue
 * @extends PrometheusController
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class AppProjectIssuePageController extends PrometheusController {
    /**
     * We are pre-loading the project issues and the users in the
     * system when a use navigates to the project view. Inside the
     * this page we are simply fetching the information stored in
     * the project controller. For that purpose we are loading injecting
     * the project controller controller inside this controller.
     *
     * @property projectController
     * @type Prometheus.Controllers.Project
     * @for Create
     * @private
     */
    @controller('app.project') projectController;

    /**
     * Query params that the controller support.
     *
     * @property queryParams
     * @type Array
     * @for AppProjectIssuePageController
     * @public
     */
    queryParams = ['s_id'];

    /**
     * The Hermes relay, the current user comes from the base controller
     *
     * @property hermes
     * @type Ember.Service
     * @public
     */
    @service hermes;

    /**
     * Reads the runs of the open issue that are still active
     *
     * @property workflowRuns
     * @type Ember.Service
     * @public
     */
    @service workflowRuns;

    /**
     * The runs of the open issue that are active, `{ id, workflowId }` each: the Automation running tag
     *
     * @property activeRuns
     * @type Array
     * @public
     */
    @tracked activeRuns = [];

    /** Counter of the latest read of the active runs, so a slower older read is dropped. */
    activeRunsRequest = 0;

    /** Ids of runs that started since the latest read began, which that read may not list yet. */
    startedSinceRead = new Set();

    /** Ids of runs that finished since the latest read began, which that read may still list. */
    finishedSinceRead = new Set();

    /**
     * Route access, for the button to the workflow's runs
     *
     * @property acl
     * @type Ember.Service
     * @private
     */
    @service acl;

    /**
     * Disposer of the Hermes registration, null when not registered
     *
     * @property hermesDisposer
     * @type Function|null
     * @private
     */
    hermesDisposer = null;

    /**
     * Counts the live events that make the Automation runs box reload
     *
     * @property runsVersion
     * @type Number
     * @public
     */
    @tracked runsVersion = 0;

    /**
     * Ids of comments deleted remotely, so a pending created lookup does not add them back
     *
     * @property deletedCommentIds
     * @type Set
     * @private
     */
    deletedCommentIds = new Set();

    /**
     * The project the Hermes registration is for, which the re-read of the open issue queries in
     *
     * @property hermesProjectId
     * @type String|null
     * @private
     */
    hermesProjectId = null;

    /**
     * Re-reads the open issue with its relations; only the newest read is applied (latest request wins)
     *
     * @property issueRefresh
     * @type AsyncResource
     * @private
     */
    issueRefresh = new AsyncResource({
        owner: this,
        load: ({ projectId, issueNumber }) => this.store.query('issue', issuePageQuery(projectId, issueNumber))
    });

    /**
     * Registers the events of the open issue with Hermes for the tracked project
     *
     * @method registerHermesIntents
     * @param {String} projectId
     * @returns {void}
     * @public
     */
    registerHermesIntents(projectId) {
        this.unregisterHermesIntents();
        this.deletedCommentIds = new Set();
        this.hermesProjectId = projectId || null;
        if (!projectId) {
            return;
        }
        this.activeRuns = [];
        this.refreshActiveRuns();
        this.hermesDisposer = this.hermes.register(this, projectId, {
            'issue.status.changed': envelope => {
                if (isOpenIssueEvent(this.issue, envelope)) {
                    this.applyStatus(envelope);
                }
            },
            'issue.assignee.changed': envelope => {
                if (isOpenIssueEvent(this.issue, envelope)) {
                    this.applyAssignee(envelope);
                }
            },
            'conversation.comment.created': envelope => {
                if (isIssueRoomEvent(this.issue, envelope)) {
                    this.applyCommentCreated(envelope);
                }
            },
            'conversation.comment.updated': envelope => {
                if (isIssueRoomEvent(this.issue, envelope)) {
                    this.applyCommentUpdated(envelope);
                }
            },
            'conversation.comment.deleted': envelope => {
                if (isIssueRoomEvent(this.issue, envelope)) {
                    this.applyCommentDeleted(envelope);
                }
            },
            'workflow.run.started': envelope => {
                this.applyWorkflowRunStarted(envelope);
            },
            'workflow.run.finished': envelope => {
                this.applyWorkflowRunFinished(envelope);
            }
        }, {
            onReconnect: () => {
                this.runsVersion++;
                this.refreshActiveRuns();
                this.refreshIssue();
            }
        });
    }

    /**
     * Disposes the Hermes registration
     *
     * @method unregisterHermesIntents
     * @returns {void}
     * @public
     */
    unregisterHermesIntents() {
        this.hermesDisposer?.();
        this.hermesDisposer = null;
        this.issueRefresh.reset();
    }

    /**
     * Whether the issue is still the open one and the controller is alive
     *
     * @method isStillOpen
     * @param {Object} issue
     * @returns {Boolean}
     * @private
     */
    isStillOpen(issue) {
        return !this.isDestroying && !this.isDestroyed && this.issue === issue;
    }

    /**
     * The name of the user who made the change when it was somebody else, null otherwise
     *
     * @method otherActorName
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise<String|null>}
     * @private
     */
    async otherActorName(envelope) {
        let actorId = envelope?.actorId;
        if (!actorId || actorId === this.currentUser.user?.id) {
            return null;
        }
        let actor = await findOrLoad(this.store, 'user', actorId);
        return actor?.name || null;
    }

    /**
     * Applies a remote status change onto the open issue without saving it
     *
     * The state is applied at once, only the toast waits for the actor to load.
     *
     * @method applyStatus
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise}
     * @private
     */
    async applyStatus(envelope) {
        let issue = this.issue;
        let changes = envelope.changes || {};
        let status = resolveStatusName(changes, this.issueStatuses);
        if (!status) {
            return;
        }
        issue.set('status', status);
        if (changes.statusId) {
            issue.set('statusId', String(changes.statusId));
        }
        await this.notifyActor(issue, envelope, 'statusChanged', () => ({ status: issueStatusLabel(this.intl, status) }));
    }

    /**
     * Applies a remote assignee change onto the open issue without saving it
     *
     * The assignee is set at once from the event, only the toast waits for the name to load.
     *
     * @method applyAssignee
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise}
     * @private
     */
    async applyAssignee(envelope) {
        let issue = this.issue;
        applyIssueAssigneeChange(this.store, issue, envelope);
        let assignee = null;
        try {
            assignee = await issue.get('assignedTo');
            if (assignee && !assignee.get('name')) {
                await this.store.findRecord('user', assignee.get('id'), { reload: true });
            }
        } catch (error) {
            this.logLiveFailure(error);
            return;
        }
        await this.notifyActor(issue, envelope, 'assigneeChanged', () => ({ assignee: assignee?.get('name') || '' }));
    }

    /**
     * Toasts a change made by somebody else, best effort: a failure never undoes the applied change
     *
     * @method notifyActor
     * @param {Object} issue The issue the event was applied to
     * @param {Object} envelope Domain-event envelope
     * @param {String} key Translation key under views.app.issue.detail.live
     * @param {Function} [values] Returns the extra translation values
     * @returns {Promise}
     * @private
     */
    async notifyActor(issue, envelope, key, values) {
        try {
            let actorName = await this.otherActorName(envelope);
            if (actorName && this.hermesDisposer && this.isStillOpen(issue)) {
                postToast(this.intl, `views.app.issue.detail.live.${key}`, 'info', { user: actorName, ...(values ? values() : {}) });
            }
        } catch (error) {
            this.logLiveFailure(error);
        }
    }

    /**
     * Adds a remotely created comment to the open issue once
     *
     * @method applyCommentCreated
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise}
     * @private
     */
    async applyCommentCreated(envelope) {
        let issue = this.issue;
        let id = String(envelope.resource.id);
        if (this.deletedCommentIds.has(id) || toArray(issue.comments).find((item) => item.id === id)) {
            return;
        }
        try {
            let comment = await this.store.findRecord('comment', id);
            if (!this.isStillOpen(issue) || this.deletedCommentIds.has(id)) {
                return;
            }
            if (toArray(issue.comments).find((item) => item.id === comment.id)) {
                return;
            }
            pushIfMissing(issue.comments, comment);
        } catch (error) {
            this.logLiveFailure(error);
            return;
        }
        await this.notifyActor(issue, envelope, 'commented');
    }

    /**
     * Reloads a remotely edited comment when the open issue lists it
     *
     * @method applyCommentUpdated
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise}
     * @private
     */
    async applyCommentUpdated(envelope) {
        let issue = this.issue;
        let comment = toArray(issue.comments).find((item) => item.id === String(envelope.resource.id));
        if (!comment) {
            return;
        }
        try {
            await comment.reload();
        } catch (error) {
            this.logLiveFailure(error);
            return;
        }
        await this.notifyActor(issue, envelope, 'commentEdited');
    }

    /**
     * Removes a remotely deleted comment from the open issue and unloads it
     *
     * @method applyCommentDeleted
     * @param {Object} envelope Domain-event envelope
     * @returns {void}
     * @private
     */
    applyCommentDeleted(envelope) {
        let id = String(envelope.resource.id);
        this.deletedCommentIds.add(id);
        let comment = toArray(this.issue.comments).find((item) => item.id === id);
        if (!comment) {
            return;
        }
        removeById(this.issue.comments, id);
        comment.unloadRecord();
    }

    /**
     * Reads the active runs of the open issue, for the Automation running tag. A failed read keeps what is shown:
     * the tag is a hint, and the next event or reconnect reads again.
     *
     * @method refreshActiveRuns
     * @returns {Promise}
     * @private
     */
    async refreshActiveRuns() {
        let issue = this.issue;
        if (!issue?.id || !this.acl.checkAccess('workflowrun.read')) {
            return;
        }
        let request = ++this.activeRunsRequest;
        this.finishedSinceRead = new Set();
        this.startedSinceRead = new Set();
        let runs;
        try {
            runs = await this.workflowRuns.loadActiveRuns('Issue', issue.id);
        } catch (error) {
            this.logLiveFailure(error);
            return;
        }
        if (request !== this.activeRunsRequest || !this.hermesDisposer || !this.isStillOpen(issue)) {
            return;
        }
        let known = new Set(runs.map(run => run.id));
        let live = this.activeRuns.filter(run => this.startedSinceRead.has(run.id) && !known.has(run.id));
        this.activeRuns = [...runs, ...live].filter(run => !this.finishedSinceRead.has(run.id));
    }

    /**
     * Adds the run to the active runs when it started on the open issue
     *
     * @method applyWorkflowRunStarted
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise}
     * @private
     */
    async applyWorkflowRunStarted(envelope) {
        let issue = this.issue;
        let run;
        try {
            run = await resolveFinishedRun(this.store, envelope);
        } catch (error) {
            this.logLiveFailure(error);
            return;
        }
        if (!this.hermesDisposer || !this.isStillOpen(issue) || !isRunOnIssue(run, issue) || run.test || !isOpenStatus(run.status)) {
            return;
        }
        if (this.finishedSinceRead.has(run.id) || this.activeRuns.some(active => active.id === run.id)) {
            return;
        }
        this.startedSinceRead.add(run.id);
        this.activeRuns = [...this.activeRuns, { id: run.id, workflowId: run.workflowId }];
        this.runsVersion++;
    }

    /**
     * Re-reads the open issue when a workflow run on it finished, and toasts a failed run
     *
     * Gaia sends only ids: the run's record comes from the event, or from the run when the event lacks it.
     *
     * @method applyWorkflowRunFinished
     * @param {Object} envelope Domain-event envelope
     * @returns {Promise}
     * @private
     */
    async applyWorkflowRunFinished(envelope) {
        let issue = this.issue;
        let run;
        try {
            run = await resolveFinishedRun(this.store, envelope);
        } catch (error) {
            this.logLiveFailure(error);
            return;
        }
        if (!this.hermesDisposer || !this.isStillOpen(issue) || !isRunOnIssue(run, issue)) {
            return;
        }
        this.finishedSinceRead.add(run.id);
        this.activeRuns = this.activeRuns.filter(active => active.id !== run.id);
        this.runsVersion++;
        if (run.status === RUN_FAILED && !run.test) {
            this.notifyRunFailed(run);
        }
        await this.refreshIssue();
    }

    /**
     * Toasts that a workflow run on the open issue failed, with a button to the workflow's runs when the
     * user may open the workflow
     *
     * @method notifyRunFailed
     * @param {Object} run As returned by resolveFinishedRun
     * @returns {void}
     * @private
     */
    notifyRunFailed(run) {
        let workflowId = run.workflowId;
        let canOpen = Boolean(workflowId) && this.acl.hasRouteAccess('app.workflow.page');
        this.toasts.show({
            kind: 'error',
            text: this.intl.t('views.app.issue.detail.live.workflowRunFailed'),
            actionLabel: canOpen ? this.intl.t('views.app.issue.detail.live.viewRuns') : undefined,
            onAction: canOpen ? () => this.router.transitionTo('app.workflow.page', workflowId) : undefined
        });
    }

    /**
     * Re-reads the open issue with its comments and activities and regroups the activities.
     * The newest read wins; a read that finishes after the page left the issue is dropped.
     *
     * @method refreshIssue
     * @returns {Promise}
     * @public
     */
    async refreshIssue() {
        let issue = this.issue;
        if (!issue || !this.hermesProjectId) {
            return;
        }
        let result = await this.issueRefresh.run({ projectId: this.hermesProjectId, issueNumber: issue.issueNumber });
        if (this.issueRefresh.error) {
            this.logLiveFailure(this.issueRefresh.error);
            return;
        }
        let fresh = result ? objectAt(result, 0) : null;
        if (!fresh || !this.isStillOpen(issue) || String(fresh.id) !== String(issue.id)) {
            return;
        }
        set(this, 'activities', groupActivitiesByDay(fresh.activities));
    }

    /**
     * Logs a failed live update, the page stays as it is
     *
     * @method logLiveFailure
     * @param {Error} error
     * @returns {void}
     * @private
     */
    logLiveFailure(error) {
        console.warn('AppProjectIssuePageController: live update failed', error);  
    }
}