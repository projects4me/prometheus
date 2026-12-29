/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The integrationoptionlist model: the choices of one connector action field, fetched by Gaia on the external lane.
 * Created `pending`; the job fills in the options and sets `done` or `failed`, so the UI re-reads the row.
 *
 * @class Integrationoptionlist
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationoptionlistModel extends Model {
    /**
     * @property connectionId
     * @for Integrationoptionlist
     * @public
     */
    @attr('string') connectionId;

    /**
     * @property operation
     * @for Integrationoptionlist
     * @public
     */
    @attr('string') operation;

    /**
     * @property field
     * @for Integrationoptionlist
     * @public
     */
    @attr('string') field;

    /**
     * The values of the fields this one depends on, as an object (a JSON text from Gaia is parsed)
     *
     * @property context
     * @for Integrationoptionlist
     * @public
     */
    @attr() context;

    /**
     * pending, done or failed
     *
     * @property status
     * @for Integrationoptionlist
     * @public
     */
    @attr('string') status;

    /**
     * The choices, as [{ value, label }] (a JSON text from Gaia is parsed)
     *
     * @property options
     * @for Integrationoptionlist
     * @public
     */
    @attr() options;

    /**
     * Whether the connector had more choices than Gaia stored
     *
     * @property truncated
     * @for Integrationoptionlist
     * @public
     */
    @attr('boolean') truncated;

    /**
     * @property error
     * @for Integrationoptionlist
     * @public
     */
    @attr('string') error;

    /**
     * @property finishedAt
     * @for Integrationoptionlist
     * @public
     */
    @attr('string') finishedAt;
}
