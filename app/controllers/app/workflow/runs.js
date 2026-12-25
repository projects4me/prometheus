/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import UrlState from 'prometheus/utils/state/url-state';
import ListLoader from 'prometheus/utils/state/list-loader';
import {
    RUN_LIST_PARAMS, STATUS_FILTERS, DEFAULT_STATUS, PAGE_SIZE, statusFilter, buildRunListRequest, issuesQuery, parentRunId
} from 'prometheus/utils/workflow/run-list';
import { isKnownTrigger, formatSpan, runReference, spanBetween } from 'prometheus/utils/workflow/run-facts';
import { kindLabelKey } from 'prometheus/utils/workflow/node-catalog';
import { isOpenStatus } from 'prometheus/utils/workflow/run-timeline';

const ROUTE = 'app.workflow.runs';

/**
 * The runs list of a workflow: the status filter and the page in the URL, the page of runs and the issues of their
 * records. The model is { workflow, workflowId, state }.
 *
 * @class AppWorkflowRunsController
 * @namespace Prometheus.Controllers
 * @extends Ember.Controller
 */
export default class AppWorkflowRunsController extends Controller {
    /**
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    /**
     * @property intl
     * @type Ember.Service
     * @public
     */
    @service intl;

    /**
     * The query params of the list, all kept without refreshing the route
     *
     * @property queryParams
     * @type Array
     * @public
     */
    queryParams = Object.keys(RUN_LIST_PARAMS);

    /**
     * The status filter: all, active, failed, completed or cancelled
     *
     * @property status
     * @type String
     * @public
     */
    @tracked status = DEFAULT_STATUS;

    /**
     * The page of the list, 1 based
     *
     * @property page
     * @type Number
     * @public
     */
    @tracked page = 1;

    /**
     * The id of the run whose child runs are listed, empty for all the runs of the workflow
     *
     * @property parent
     * @type String
     * @public
     */
    @tracked parent = '';

    /**
     * The issues of the listed runs' records, by id
     *
     * @property issues
     * @type Object
     */
    @tracked issues = {};

    /**
     * The run whose children are listed, null until it is read or when it can't be
     *
     * @property parentRun
     * @type Prometheus.Models.Workflowrun
     */
    @tracked parentRun = null;

    pageSize = PAGE_SIZE;

    sequence = 0;

    constructor() {
        super(...arguments);
        this.runList = new ListLoader({
            store: this.store,
            modelName: 'workflowrun',
            pageSize: PAGE_SIZE,
            owner: this,
            buildRequest: values => buildRunListRequest(values)
        });
        this.urlState = new UrlState(this, { schema: RUN_LIST_PARAMS, routeName: ROUTE });
        this.urlState.onChange(() => this.load());
    }

    /**
     * @property workflowId
     * @type String
     */
    get workflowId() {
        return this.model?.workflowId;
    }

    /**
     * The shown filter, All for a value that is not one
     *
     * @property filter
     * @type String
     */
    get filter() {
        return statusFilter(this.status);
    }

    /**
     * The options of the status filter
     *
     * @property filterOptions
     * @type Array
     */
    get filterOptions() {
        return Object.keys(STATUS_FILTERS).map(value => ({ value, label: this.intl.t(`views.app.workflow.runsList.filters.${value}`) }));
    }

    /**
     * The columns of the table
     *
     * @property columns
     * @type Array
     */
    get columns() {
        let label = key => this.intl.t(`views.app.workflow.runsList.columns.${key}`);
        return [
            { key: 'status', label: label('status'), role: 'main' },
            { key: 'trigger', label: label('trigger') },
            { key: 'record', label: label('record') },
            { key: 'startedAt', label: label('startedAt') },
            { key: 'duration', label: label('duration'), class: 'workflow-runs-list__optional' },
            { key: 'version', label: label('version'), class: 'workflow-runs-list__optional' }
        ];
    }

    /**
     * The runs of the page
     *
     * @property runs
     * @type Array
     */
    get runs() {
        return this.runList.items;
    }

    /**
     * The offset of the first row of the page
     *
     * @property offset
     * @type Number
     */
    get offset() {
        return (Math.max(1, Number(this.page) || 1) - 1) * PAGE_SIZE;
    }

    /**
     * Whether the list is narrowed to the child runs of one run
     *
     * @property isChildList
     * @type Boolean
     */
    get isChildList() {
        return Boolean(parentRunId(this.parent));
    }

    /**
     * "Run 3f9a1c2e", the run whose children are listed
     *
     * @property parentReference
     * @type String
     */
    get parentReference() {
        return runReference(parentRunId(this.parent));
    }

    /**
     * Whether the workflow has no run at all (no filter, no parent, an empty first page)
     *
     * @property hasNoRuns
     * @type Boolean
     */
    get hasNoRuns() {
        return !this.runs.length && this.filter === DEFAULT_STATUS && !this.isChildList && this.page === 1;
    }

    /**
     * The name of the filter, in the lower case of the empty message
     *
     * @property filterName
     * @type String
     */
    get filterName() {
        return this.intl.t(`views.app.workflow.runsList.filters.${this.filter}`).toLowerCase();
    }

    /**
     * Starts the list for the workflow the route loaded
     *
     * @method show
     * @param {Object} model
     * @public
     */
    show(model) {
        ++this.sequence;
        this.issues = {};
        this.parentRun = null;
        this.runList.reset();
        if (model?.state === 'ok') {
            this.load();
        }
    }

    /**
     * Loads the page for the URL params, then the issues of its records in one request
     *
     * @method load
     * @returns {Promise}
     * @public
     */
    async load() {
        if (this.model?.state !== 'ok') {
            return;
        }
        let token = ++this.sequence;
        await Promise.all([
            this.runList.run({ ...this.urlState.values, workflowId: this.workflowId }).then(() => token === this.sequence && this.loadIssues(token)),
            this.loadParent(token)
        ]);
    }

    /**
     * Reads the run whose children are listed, for the link back to it; a failure drops the link
     *
     * @method loadParent
     * @param {Number} token the load this belongs to
     * @private
     */
    async loadParent(token) {
        if (!parentRunId(this.parent)) {
            this.parentRun = null;
            return;
        }
        if (this.parentRun && String(this.parentRun.id) === String(this.parent)) {
            return;
        }
        try {
            let run = await this.store.findRecord('workflowrun', this.parent);
            if (!this.isDestroying && !this.isDestroyed && token === this.sequence) {
                this.parentRun = run;
            }
        } catch {
            if (!this.isDestroying && !this.isDestroyed && token === this.sequence) {
                this.parentRun = null;
            }
        }
    }

    /**
     * Reads the issues the page's runs are about; a failure leaves the plain "Issue 5" text
     *
     * @method loadIssues
     * @param {Number} token the load this belongs to
     * @private
     */
    async loadIssues(token) {
        let request = issuesQuery(this.runs);
        if (!request) {
            this.issues = {};
            return;
        }
        try {
            let records = await this.store.query('issue', request);
            if (this.isDestroying || this.isDestroyed || token !== this.sequence) {
                return;
            }
            this.issues = Object.fromEntries(records.slice().map(issue => [String(issue.id), issue]));
        } catch {
            if (!this.isDestroying && !this.isDestroyed && token === this.sequence) {
                this.issues = {};
            }
        }
    }

    /**
     * The trigger label of a run: the catalog's, the raw event name for an event the catalog doesn't know
     *
     * @method triggerLabel
     * @param {Prometheus.Models.Workflowrun} run
     * @returns {String}
     * @public
     */
    triggerLabel = run => {
        let name = run.eventName;
        return isKnownTrigger(name) ? this.intl.t(kindLabelKey(name)) : name;
    };

    /**
     * The duration of a run: "Running for 2m" while it is active, empty when it has no start
     *
     * @method durationOf
     * @param {Prometheus.Models.Workflowrun} run
     * @returns {String}
     * @public
     */
    durationOf = run => {
        let span = spanBetween(run.startedAt, run.finishedAt);
        if (span === null) {
            return '';
        }
        return isOpenStatus(run.status)
            ? this.intl.t('views.app.workflow.run.runningFor', { span: formatSpan(span) })
            : formatSpan(span);
    };

    /**
     * The issue a run is about, undefined when it is not loaded
     *
     * @method issueOf
     * @param {Prometheus.Models.Workflowrun} run
     * @returns {Prometheus.Models.Issue|undefined}
     * @public
     */
    issueOf = run => (run.entityType === 'Issue' ? this.issues[String(run.entityId)] : undefined);

    /**
     * Applies a status filter and goes back to the first page
     *
     * @method setStatus
     * @param {String} status
     * @public
     */
    @action setStatus(status) {
        this.urlState.set({ status: statusFilter(status) });
    }

    /**
     * Clears the status filter
     *
     * @method showAll
     * @public
     */
    @action showAll() {
        this.urlState.set({ status: DEFAULT_STATUS });
    }

    /**
     * Goes to the page that starts at an offset
     *
     * @method changePage
     * @param {Number} offset
     * @public
     */
    @action changePage(offset) {
        this.urlState.set({ page: Math.floor(offset / PAGE_SIZE) + 1 });
    }

    /**
     * Reloads the page
     *
     * @method refresh
     * @public
     */
    @action refresh() {
        return this.load();
    }

    /**
     * Retries a failed load
     *
     * @method retry
     * @public
     */
    @action retry() {
        return this.load();
    }
}
