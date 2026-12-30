/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The integrationfieldlist model: the custom fields a connection's connector lists for one trigger event type,
 * fetched by Gaia on the external lane. Created `pending`; the job fills in the fields and sets `done` or
 * `failed`, so the UI re-reads the row.
 *
 * @class Integrationfieldlist
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationfieldlistModel extends Model {
    /**
     * @property connectionId
     * @for Integrationfieldlist
     * @public
     */
    @attr('string') connectionId;

    /**
     * @property eventType
     * @for Integrationfieldlist
     * @public
     */
    @attr('string') eventType;

    /**
     * pending, done or failed
     *
     * @property status
     * @for Integrationfieldlist
     * @public
     */
    @attr('string') status;

    /**
     * The fields, as [{ path, title, type }], paths relative to the payload (a JSON text from Gaia is parsed)
     *
     * @property fields
     * @for Integrationfieldlist
     * @public
     */
    @attr() fields;

    /**
     * Whether the connector had more fields than Gaia stored
     *
     * @property truncated
     * @for Integrationfieldlist
     * @public
     */
    @attr('boolean') truncated;

    /**
     * @property error
     * @for Integrationfieldlist
     * @public
     */
    @attr('string') error;

    /**
     * @property finishedAt
     * @for Integrationfieldlist
     * @public
     */
    @attr('string') finishedAt;
}
