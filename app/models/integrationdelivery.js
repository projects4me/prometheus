/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The integrationdelivery model: one call a workflow step made to an external system, written by Gaia's
 * integrations and read-only here
 *
 * @class Integrationdelivery
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationdeliveryModel extends Model {
    /**
     * The id of the connection the call went through
     *
     * @property connectionId
     * @for Integrationdelivery
     * @public
     */
    @attr('string') connectionId;

    /**
     * The id of the workflow run step that made the call
     *
     * @property stepId
     * @for Integrationdelivery
     * @public
     */
    @attr('string') stepId;

    /**
     * @property attempt
     * @for Integrationdelivery
     * @public
     */
    @attr('number') attempt;

    /**
     * @property operation
     * @for Integrationdelivery
     * @public
     */
    @attr('string') operation;

    /**
     * success or an error outcome
     *
     * @property outcome
     * @for Integrationdelivery
     * @public
     */
    @attr('string') outcome;

    /**
     * @property businessOutcome
     * @for Integrationdelivery
     * @public
     */
    @attr('string') businessOutcome;

    /**
     * @property httpStatus
     * @for Integrationdelivery
     * @public
     */
    @attr('number') httpStatus;

    /**
     * @property durationMs
     * @for Integrationdelivery
     * @public
     */
    @attr('number') durationMs;

    /**
     * @property remoteRequestId
     * @for Integrationdelivery
     * @public
     */
    @attr('string') remoteRequestId;

    /**
     * @property responseExcerpt
     * @for Integrationdelivery
     * @public
     */
    @attr('string') responseExcerpt;

    /**
     * @property error
     * @for Integrationdelivery
     * @public
     */
    @attr('string') error;

    /**
     * @property errorClass
     * @for Integrationdelivery
     * @public
     */
    @attr('string') errorClass;

    /**
     * @property createdAt
     * @for Integrationdelivery
     * @public
     */
    @attr('string') createdAt;
}
