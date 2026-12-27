/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The integrationconnectiontest model: one run of a connector's side-effect-free test. Created queued; Gaia's job
 * fills in the result, so the UI re-reads the row until it leaves `queued`.
 *
 * @class Integrationconnectiontest
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationconnectiontestModel extends Model {
    /**
     * @property connectionId
     * @for Integrationconnectiontest
     * @public
     */
    @attr('string') connectionId;

    /**
     * queued, passed or failed
     *
     * @property status
     * @for Integrationconnectiontest
     * @public
     */
    @attr('string') status;

    /**
     * @property message
     * @for Integrationconnectiontest
     * @public
     */
    @attr('string') message;

    /**
     * The scopes the credentials lack: a JSON list in a text column, so a string or an array
     *
     * @property missingScopes
     * @for Integrationconnectiontest
     * @public
     */
    @attr() missingScopes;

    /**
     * @property finishedAt
     * @for Integrationconnectiontest
     * @public
     */
    @attr('string') finishedAt;

    /**
     * @property dateCreated
     * @for Integrationconnectiontest
     * @public
     */
    @attr('string') dateCreated;
}
