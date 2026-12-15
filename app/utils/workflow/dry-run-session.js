/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import RunTrace from 'prometheus/utils/workflow/run-trace';
import { readResult } from 'prometheus/utils/workflow/dry-run';

const POLL_MS = 2000;
const STALL_MS = 5000;
const GIVE_UP_MS = 120000;
const MAX_POLL_FAILURES = 3;

/**
 * The state of the dry-run panel: it creates a workflowdryrun, polls it until Gaia is done and keeps the result
 * to draw. Only the answer for the current dry run counts; closing or clearing drops the ones on the way.
 *
 * @class DryRunSession
 * @namespace Prometheus.Utils.Workflow
 */
export default class DryRunSession {
    /**
     * @property isRunning
     * @type Boolean
     */
    @tracked isRunning = false;

    /**
     * Whether the dry run has taken longer than the interactive wait
     *
     * @property isStalled
     * @type Boolean
     */
    @tracked isStalled = false;

    /**
     * The read result of a finished dry run: { steps, path, validationErrors }
     *
     * @property result
     * @type Object
     */
    @tracked result = null;

    /**
     * Gaia's status of the shown dry run
     *
     * @property status
     * @type String
     */
    @tracked status = null;

    /**
     * Gaia's message of a dry run that didn't end `done`
     *
     * @property message
     * @type String
     */
    @tracked message = null;

    /**
     * Whether the polling gave up
     *
     * @property gaveUp
     * @type Boolean
     */
    @tracked gaveUp = false;

    /**
     * @param {Object} options
     * @param {Ember.Service} options.store
     * @param {Function} options.onFailure called with the error when the request to start fails
     */
    constructor({ store, onFailure }) {
        this.store = store;
        this.onFailure = onFailure;
        this.token = 0;
        this.timers = [];
        this.polls = [];
    }

    /**
     * The path of the result over the flow, null without a result
     *
     * @property trace
     * @type RunTrace
     */
    get trace() {
        return this.result ? new RunTrace(this.result.steps) : null;
    }

    /**
     * Starts a dry run and follows it until Gaia is done
     *
     * @method start
     * @param {Object} attributes workflowId, source, sample, outcomes
     */
    async start(attributes) {
        this.clear();
        let token = this.token;
        this.isRunning = true;
        let record = this.store.createRecord('workflowdryrun', attributes);
        try {
            await record.save();
        } catch (error) {
            record.unloadRecord();
            if (token === this.token) {
                this.isRunning = false;
                this.onFailure(error);
            }
            return;
        }
        if (token !== this.token) {
            return;
        }
        this.timers.push(setTimeout(() => {
            if (token === this.token) {
                this.isStalled = true;
            }
        }, STALL_MS));
        await this._follow(token, record, Date.now(), 0);
    }

    /**
     * Drops the shown result and the answers still on the way
     *
     * @method clear
     */
    clear() {
        this.token++;
        this.timers.forEach(timer => clearTimeout(timer));
        this.timers = [];
        this.polls.forEach(poll => clearTimeout(poll));
        this.polls = [];
        this.isRunning = false;
        this.isStalled = false;
        this.result = null;
        this.status = null;
        this.message = null;
        this.gaveUp = false;
    }

    /**
     * @method _follow
     * @param {Number} token
     * @param {Prometheus.Models.Workflowdryrun} record
     * @param {Number} startedAt
     * @param {Number} failures polls failed in a row
     * @private
     */
    async _follow(token, record, startedAt, failures) {
        let current = record;
        if (!['queued', 'running'].includes(record.status)) {
            return this._finish(token, record);
        }
        await new Promise(resolve => this.polls.push(setTimeout(resolve, POLL_MS)));
        if (token !== this.token) {
            return;
        }
        try {
            current = await this.store.findRecord('workflowdryrun', record.id, { reload: true });
            failures = 0;
        } catch {
            failures++;
        }
        if (token !== this.token) {
            return;
        }
        if (failures >= MAX_POLL_FAILURES || Date.now() - startedAt >= GIVE_UP_MS) {
            this.timers.forEach(timer => clearTimeout(timer));
            this.timers = [];
            this.isRunning = false;
            this.isStalled = false;
            this.gaveUp = true;
            return;
        }
        return this._follow(token, current, startedAt, failures);
    }

    /**
     * @method _finish
     * @param {Number} token
     * @param {Prometheus.Models.Workflowdryrun} record
     * @private
     */
    _finish(token, record) {
        if (token !== this.token) {
            return;
        }
        this.status = record.status;
        this.message = record.status === 'done' ? null : record.error || String(record.status);
        this.result = readResult(record.result);
        this.timers.forEach(timer => clearTimeout(timer));
        this.timers = [];
        this.isRunning = false;
        this.isStalled = false;
    }
}
