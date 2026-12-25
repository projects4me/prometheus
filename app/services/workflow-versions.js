/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';

/**
 * Reads and creates the versions of a workflow; creating one publishes the workflow's saved draft
 *
 * @class WorkflowVersions
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class WorkflowVersionsService extends Service {
    /**
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    /**
     * The latest published version of a workflow
     *
     * @method latest
     * @param {String} workflowId
     * @return {Promise} resolves to a Workflowversion, null when the workflow was never published
     * @public
     */
    async latest(workflowId) {
        let versions = await this.store.query('workflowversion', {
            query: `(Workflowversion.workflowId : ${workflowId})`,
            sort: 'Workflowversion.number',
            order: 'DESC',
            limit: 1
        });
        return versions.slice()[0] ?? null;
    }

    /**
     * All versions of a workflow, newest first
     *
     * @method list
     * @param {String} workflowId
     * @return {Promise} resolves to an array of Workflowversion
     * @public
     */
    async list(workflowId) {
        let versions = await this.store.query('workflowversion', {
            query: `(Workflowversion.workflowId : ${workflowId})`,
            sort: 'Workflowversion.number',
            order: 'DESC',
            limit: -1
        });
        return versions.slice().sort((a, b) => Number(b.number) - Number(a.number));
    }

    /**
     * Asks Gaia for the projected load of a workflow's saved draft
     *
     * @method estimate
     * @param {Prometheus.Models.Workflow} workflow
     * @return {Promise} resolves to the estimate (verdict, figures, advice, notes)
     * @public
     */
    async estimate(workflow) {
        let record = this.store.createRecord('capacityestimate', { workflowId: String(workflow.id), workflowVersionId: null });
        try {
            let saved = await record.save();
            return saved.verdict;
        } finally {
            record.unloadRecord();
        }
    }

    /**
     * Publishes the saved draft of a workflow as its next version. Gaia checks the graph, numbers the version
     * and makes the workflow Active; it refuses with a 422 when the graph has errors or has not changed, with a
     * 409 when the load is near the limit and `confirmLoad` is not set, and with a 422 above the ceiling.
     *
     * @method publish
     * @param {Prometheus.Models.Workflow} workflow
     * @param {Boolean} confirmLoad the person accepted a load near the limit
     * @return {Promise} resolves to the new Workflowversion
     * @public
     */
    async publish(workflow, confirmLoad = false) {
        let version = this.store.createRecord('workflowversion', { workflowId: String(workflow.id) });
        if (confirmLoad) {
            version.confirmLoad = true;
        }
        try {
            return await version.save();
        } catch (error) {
            version.unloadRecord();
            throw error;
        }
    }

    /**
     * The estimate in a publish refused for the load, null for any other refusal
     *
     * @method capacityRefusal
     * @param {Error} error
     * @return {Object|null}
     * @public
     */
    capacityRefusal(error) {
        let entry = (Array.isArray(error?.errors) ? error.errors : []).find(candidate => candidate?.meta?.capacity);
        return entry ? entry.meta.capacity : null;
    }
}
