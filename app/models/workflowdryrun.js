/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The workflowdryrun model: a dry run of a workflow's draft or a version, run by Gaia as a job. It is created
 * `queued` and read until its status leaves queued and running; its result holds the path and the steps.
 *
 * @class Workflowdryrun
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class WorkflowdryrunModel extends Model {
    /**
     * @property workflowId
     * @for Workflowdryrun
     * @public
     */
    @attr('string') workflowId;

    /**
     * 'draft' or the id of a version
     *
     * @property source
     * @for Workflowdryrun
     * @public
     */
    @attr('string') source;

    /**
     * The record (or the called trigger's inputs) the dry run starts from
     *
     * @property sample
     * @for Workflowdryrun
     * @public
     */
    @attr() sample;

    /**
     * The port each waiting step takes, by node id
     *
     * @property outcomes
     * @for Workflowdryrun
     * @public
     */
    @attr() outcomes;

    /**
     * queued, running, done, failed, or a status Gaia adds later
     *
     * @property status
     * @for Workflowdryrun
     * @public
     */
    @attr('string') status;

    /**
     * Gaia's message when the dry run failed
     *
     * @property error
     * @for Workflowdryrun
     * @public
     */
    @attr('string') error;

    /**
     * The path, steps and validation errors; JSON text or an object
     *
     * @property result
     * @for Workflowdryrun
     * @public
     */
    @attr() result;
}
