/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The capacityestimate model: the projected load of a workflow's draft or of one of its versions. A POST makes
 * Gaia compute the estimate while it answers; the rows are only read back by the person who made them.
 *
 * @class Capacityestimate
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class CapacityestimateModel extends Model {
    /**
     * @property workflowId
     * @for Capacityestimate
     * @public
     */
    @attr('string') workflowId;

    /**
     * The version estimated, null for the draft
     *
     * @property workflowVersionId
     * @for Capacityestimate
     * @public
     */
    @attr('string') workflowVersionId;

    /**
     * The estimate: expectedRunsPerDay, peak, lanes, quotas, dbWritesPerDay, dbWritePercent, verdict
     * (fits, near or exceeds), advice and notes
     *
     * @property verdict
     * @for Capacityestimate
     * @public
     */
    @attr() verdict;

    /**
     * @property dateCreated
     * @for Capacityestimate
     * @public
     */
    @attr('string') dateCreated;
}
