/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The runattention model: one workflow run that needs someone, read from Gaia's read-only run_attention view
 * (Workflows D-021). A `failed` run failed and was not retried or replayed; an `overdue` run waits past the
 * deadline of its timer. A run has one row per reason.
 *
 * @class Runattention
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class RunattentionModel extends Model {
    /**
     * @property runId
     * @for Runattention
     * @public
     */
    @attr('string') runId;

    /**
     * @property workflowId
     * @for Runattention
     * @public
     */
    @attr('string') workflowId;

    /**
     * @property projectId
     * @for Runattention
     * @public
     */
    @attr('string') projectId;

    /**
     * @property workspaceId
     * @for Runattention
     * @public
     */
    @attr('string') workspaceId;

    /**
     * `failed` or `overdue`
     *
     * @property reason
     * @for Runattention
     * @public
     */
    @attr('string') reason;

    /**
     * When the run finished (failed) or when its timer's grace ran out (overdue)
     *
     * @property since
     * @for Runattention
     * @public
     */
    @attr('string') since;

    /**
     * The timer's due time; empty for a failed run
     *
     * @property deadline
     * @for Runattention
     * @public
     */
    @attr('string') deadline;
}
