/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import RunTrace from 'prometheus/utils/workflow/run-trace';
import { isOpenStatus } from 'prometheus/utils/workflow/run-timeline';

const POLL_MS = 5000;
const MAX_POLL_FAILURES = 3;

/**
 * The state of the runs panels under the editor: the open panel, the listed runs and the run drawn on the
 * flow. A result that arrives after the panel was switched or closed is dropped.
 *
 * @class RunSession
 * @namespace Prometheus.Utils.Workflow
 */
export default class RunSession {
    /**
     * The open panel: 'runs', 'dryrun' or null
     *
     * @property panel
     * @type String
     */
    @tracked panel = null;

    /**
     * @property runs
     * @type Array
     */
    @tracked runs = [];

    /**
     * The run (stored or simulated) whose path is drawn
     *
     * @property shownRun
     * @type Prometheus.Models.Workflowrun
     */
    @tracked shownRun = null;

    /**
     * @property runSteps
     * @type Array
     */
    @tracked runSteps = [];

    /**
     * @property isBusy
     * @type Boolean
     */
    @tracked isBusy = false;

    /**
     * The child runs of the shown run (sub-process and loop-over steps)
     *
     * @property childRuns
     * @type Array
     */
    @tracked childRuns = [];

    /**
     * Whether a retry request is on its way
     *
     * @property isRetrying
     * @type Boolean
     */
    @tracked isRetrying = false;

    /**
     * Whether a cancel request is on its way
     *
     * @property isCancelling
     * @type Boolean
     */
    @tracked isCancelling = false;

    /**
     * @param {Object} options
     * @param {WorkflowRunsService} options.service
     * @param {Function} options.onFailure called with 'load' and the error
     */
    constructor({ service, onFailure }) {
        this.service = service;
        this.onFailure = onFailure;
        this.token = 0;
    }

    /**
     * The path of the shown run, null when no run is shown
     *
     * @property trace
     * @type RunTrace
     */
    get trace() {
        return this.shownRun ? new RunTrace(this.runSteps) : null;
    }

    /**
     * The failed step a retry would start from, null when the shown run can't be retried: it isn't a failed
     * stored run, it went through Compensating, or it is a child run (retry the child run instead)
     *
     * @property retryStep
     * @type Object
     */
    get retryStep() {
        let run = this.shownRun;
        if (!run || run.test || run.status !== 'failed' || run.compensated || run.parentRunId) {
            return null;
        }
        return this.runSteps.find(step => step.status === 'failed') ?? null;
    }

    /**
     * Whether the shown run can be cancelled: a stored queued, running or waiting run (not compensating: its
     * undo steps must finish)
     *
     * @property canCancel
     * @type Boolean
     */
    get canCancel() {
        let run = this.shownRun;
        return Boolean(run) && !run.test && ['queued', 'running', 'waiting'].includes(run.status);
    }

    /**
     * Opens a panel (or closes it with null), clearing the drawn run and dropping answers still on the way
     *
     * @method open
     * @param {String} panel
     */
    open(panel) {
        this.token++;
        this.panel = panel;
        this.runs = [];
        this.shownRun = null;
        this.runSteps = [];
        this.isBusy = false;
        this.childRuns = [];
        this.isRetrying = false;
        this.isCancelling = false;
        this._stopPolling();
    }

    /**
     * @method close
     */
    close() {
        this.open(null);
    }

    /**
     * Opens the list of the workflow's runs
     *
     * @method showRuns
     * @param {String} workflowId
     */
    async showRuns(workflowId) {
        this.open('runs');
        let runs = await this._guard('load', () => this.service.loadRuns(workflowId));
        if (runs) {
            this.runs = runs;
        }
    }

    /**
     * Draws a stored run
     *
     * @method selectRun
     * @param {Prometheus.Models.Workflowrun} run
     */
    async selectRun(run) {
        let steps = await this._guard('load', () => this.service.loadSteps(run.id));
        if (steps) {
            let token = this.token;
            this.runSteps = steps;
            this.shownRun = run;
            let children = await this._loadChildren(run);
            if (token === this.token && this.shownRun === run) {
                this.childRuns = children;
                this._schedulePoll(0);
            }
        }
    }

    /**
     * Retries the shown failed run from its failed step: the run goes back to running, then reloads and the
     * view follows it again
     *
     * @method retry
     * @return {Promise<Boolean>} true when Gaia accepted the retry
     */
    async retry() {
        let run = this.shownRun;
        if (!run || this.isRetrying) {
            return false;
        }
        let token = this.token;
        this.isRetrying = true;
        let accepted = false;
        try {
            await this.service.retry(run);
            accepted = token === this.token;
        } catch (error) {
            if (token === this.token) {
                this.onFailure('retry', error);
            }
        }
        try {
            if (accepted) {
                await this._refresh(run);
                this._schedulePoll(0);
            }
        } catch {
            // the poll reports a reload that keeps failing
        } finally {
            if (token === this.token) {
                this.isRetrying = false;
            }
        }
        return accepted;
    }

    /**
     * Cancels the shown run, then reloads it and its steps. A refused cancel (409: the run ended in the
     * meantime) reloads the run too, so the page shows how it ended.
     *
     * @method cancel
     * @return {Promise<Boolean>} true when Gaia accepted the cancel
     */
    async cancel() {
        let run = this.shownRun;
        if (!run || this.isCancelling) {
            return false;
        }
        let token = this.token;
        this.isCancelling = true;
        let accepted = false;
        try {
            await this.service.cancel(run);
            accepted = token === this.token;
        } catch (error) {
            if (token === this.token) {
                this.onFailure('cancel', error);
            }
        }
        try {
            if (token === this.token) {
                await this._refresh(run);
                this._schedulePoll(0);
            }
        } catch {
            // the poll reports a reload that keeps failing
        } finally {
            if (token === this.token) {
                this.isCancelling = false;
            }
        }
        return accepted;
    }

    /**
     * @method _loadChildren
     * @param {Prometheus.Models.Workflowrun} run
     * @return {Promise<Array>} the child runs, empty when they cannot be loaded
     * @private
     */
    async _loadChildren(run) {
        try {
            return await this.service.loadChildRuns(run.id);
        } catch {
            return [];
        }
    }

    /**
     * Reloads the shown run and its steps
     *
     * @method _refresh
     * @param {Prometheus.Models.Workflowrun} run
     * @private
     */
    async _refresh(run) {
        let token = this.token;
        await this.service.reloadRun(run);
        let steps = await this.service.loadSteps(run.id);
        if (token === this.token && this.shownRun === run) {
            let children = await this._loadChildren(run);
            if (token === this.token && this.shownRun === run) {
                this.runSteps = steps;
                this.childRuns = children;
            }
        }
    }

    /**
     * While the shown stored run is queued, running, waiting or compensating, reloads it every 5 seconds; three
     * failed reloads in a row stop it with an error
     *
     * @method _schedulePoll
     * @param {Number} failures failed reloads so far, in a row
     * @private
     */
    _schedulePoll(failures) {
        this._stopPolling();
        let run = this.shownRun;
        if (!run || run.test || !isOpenStatus(run.status)) {
            return;
        }
        let token = this.token;
        this.timer = setTimeout(async () => {
            if (token !== this.token) {
                return;
            }
            try {
                await this._refresh(run);
                failures = 0;
            } catch (error) {
                failures++;
                if (failures >= MAX_POLL_FAILURES && token === this.token) {
                    this.onFailure('poll', error);
                    return;
                }
            }
            if (token === this.token) {
                this._schedulePoll(failures);
            }
        }, POLL_MS);
    }

    /**
     * @method _stopPolling
     * @private
     */
    _stopPolling() {
        clearTimeout(this.timer);
        this.timer = null;
    }

    /**
     * Runs a request and returns its result only while the panel it was started for is still open
     *
     * @method _guard
     * @param {String} kind
     * @param {Function} request
     * @return {Promise} the result, or undefined when it failed or went stale
     * @private
     */
    async _guard(kind, request) {
        let token = ++this.token;
        this.isBusy = true;
        try {
            let result = await request();
            return token === this.token ? result : undefined;
        } catch (error) {
            if (token === this.token) {
                this.onFailure(kind, error);
            }
            return undefined;
        } finally {
            if (token === this.token) {
                this.isBusy = false;
            }
        }
    }
}
