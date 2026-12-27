/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { normalizeSteps } from 'prometheus/utils/workflow/run-trace';
import { OPEN_STATUSES } from 'prometheus/utils/workflow/run-timeline';

/**
 * The run history of a workflow and its test runs, read and written through the store
 *
 * @class WorkflowRunsService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class WorkflowRunsService extends Service {
    /**
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    /**
     * The latest runs of a workflow, newest first
     *
     * @method loadRuns
     * @param {String} workflowId
     * @return {Promise} resolves to an array of workflowrun records
     * @public
     */
    async loadRuns(workflowId) {
        let runs = await this.store.query('workflowrun', {
            query: `(Workflowrun.workflowId : ${workflowId})`,
            sort: 'Workflowrun.dateCreated',
            order: 'DESC',
            limit: 20
        });
        return runs.slice();
    }

    /**
     * One page of the runs a record triggered, newest started first, with the workflows of those runs
     *
     * @method loadRecordRuns
     * @param {String} entityType e.g. 'Issue'
     * @param {String|Number} entityId
     * @param {Number} page 1-based
     * @param {Number} limit
     * @return {Promise} resolves to `{ runs, hasMore, workflows }`: records, whether more rows follow the page and a map of workflow id to record
     * @public
     */
    async loadRecordRuns(entityType, entityId, page = 1, limit = 5) {
        let result = await this.store.query('workflowrun', {
            query: `((Workflowrun.entityType : ${entityType}) AND (Workflowrun.entityId : ${entityId}))`,
            sort: 'Workflowrun.startedAt',
            order: 'DESC',
            page,
            limit
        });
        let runs = result.slice();
        let ids = [...new Set(runs.map(run => run.workflowId).filter(Boolean))];
        let workflows = {};
        if (ids.length) {
            try {
                let found = await this.store.query('workflow', {
                    query: `(${ids.map(id => `(Workflow.id : ${id})`).join(' OR ')})`,
                    limit: -1
                });
                found.slice().forEach(workflow => {
                    workflows[workflow.id] = workflow;
                });
            } catch (error) {
                // The names are decoration (e.g. no workflow.read): the rows still show, with the unknown-workflow label
                console.warn('WorkflowRunsService: the workflows of the runs could not be loaded', error);
            }
        }
        let hasMore = result.meta?.links ? Boolean(result.meta.links.next) : runs.length >= limit;
        return { runs, hasMore, workflows };
    }

    /**
     * The runs a record triggered that are still active (queued, running, waiting or compensating)
     *
     * @method loadActiveRuns
     * @param {String} entityType e.g. 'Issue'
     * @param {String|Number} entityId
     * @return {Promise} resolves to an array of `{ id, workflowId }`
     * @public
     */
    async loadActiveRuns(entityType, entityId) {
        let statuses = OPEN_STATUSES.map(status => `'${status}'`).join(',');
        let result = await this.store.query('workflowrun', {
            query: `((Workflowrun.entityType : ${entityType}) AND (Workflowrun.entityId : ${entityId}) AND (Workflowrun.status CONTAINS ${statuses}))`,
            limit: -1
        });
        return result.slice().filter(run => !run.test).map(run => ({ id: String(run.id), workflowId: run.workflowId ? String(run.workflowId) : null }));
    }

    /**
     * The steps of a stored run
     *
     * @method loadSteps
     * @param {String} runId
     * @return {Promise} resolves to the normalized steps
     * @public
     */
    async loadSteps(runId) {
        let steps = await this.store.query('workflowrunstep', {
            query: `(Workflowrunstep.runId : ${runId})`,
            sort: 'Workflowrunstep.sequence',
            order: 'ASC',
            limit: -1
        });
        return normalizeSteps(steps.slice().map(step => ({
            id: step.id,
            ...step.getProperties(
                'sequence', 'nodeId', 'category', 'kind', 'status', 'port', 'inputs', 'outputs', 'error',
                'tokenId', 'errorClass', 'attempts', 'deadline'
            )
        })));
    }

    /**
     * The child runs of a run (sub-process and loop-over steps), failed first as Gaia orders them
     *
     * @method loadChildRuns
     * @param {String} runId
     * @return {Promise} resolves to an array of workflowrun records
     * @public
     */
    async loadChildRuns(runId) {
        let runs = await this.store.query('workflowrun', {
            query: `(Workflowrun.parentRunId : ${runId})`,
            limit: -1
        });
        return runs.slice();
    }

    /**
     * Reloads a stored run
     *
     * @method reloadRun
     * @param {Prometheus.Models.Workflowrun} run
     * @return {Promise}
     * @public
     */
    reloadRun(run) {
        return run.reload();
    }

    /**
     * Asks Gaia to run a failed run again from its failed step: PATCH of the status
     *
     * @method retry
     * @param {Prometheus.Models.Workflowrun} run
     * @return {Promise}
     * @public
     */
    async retry(run) {
        run.status = 'running';
        try {
            await run.save();
        } catch (error) {
            run.rollbackAttributes();
            throw error;
        }
    }

    /**
     * Cancels a queued, running or waiting run: PATCH of the status
     *
     * @method cancel
     * @param {Prometheus.Models.Workflowrun} run
     * @return {Promise}
     * @public
     */
    async cancel(run) {
        run.status = 'cancelled';
        try {
            await run.save();
        } catch (error) {
            run.rollbackAttributes();
            throw error;
        }
    }

    /**
     * Starts a new run of the same workflow with the same input as a finished run: POST with replayOfRunId.
     * Gaia answers 422 with the reason when the replay is refused: the thrown error then has `refused` true and
     * `reason` set (`reason` is also set, possibly empty, for other failures).
     *
     * @method replay
     * @param {Prometheus.Models.Workflowrun} run
     * @return {Promise} resolves to the new workflowrun record
     * @public
     */
    async replay(run) {
        let replay = this.store.createRecord('workflowrun', { workflowId: run.workflowId, replayOfRunId: run.id });
        try {
            return await replay.save();
        } catch (error) {
            replay.unloadRecord();
            let entries = Array.isArray(error?.errors) ? error.errors : [];
            error.reason = entries.map(entry => entry?.detail).filter(Boolean).join('; ');
            error.refused = entries.some(entry => String(entry?.status) === '422');
            throw error;
        }
    }
}
