/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The integrationconnector model: one connector Gaia ships (the read-only catalog of ConnectorRegistry)
 *
 * @class Integrationconnector
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationconnectorModel extends Model {
    /**
     * @property key
     * @for Integrationconnector
     * @public
     */
    @attr('string') key;

    /**
     * @property name
     * @for Integrationconnector
     * @public
     */
    @attr('string') name;

    /**
     * @property version
     * @for Integrationconnector
     * @public
     */
    @attr('string') version;

    /**
     * The events the connector can start a workflow with, as [{ eventType, payloadSchema }]
     *
     * @property triggers
     * @for Integrationconnector
     * @public
     */
    @attr() triggers;

    /**
     * The operations the connector offers a workflow step, as [{ name, sideEffectClass, inputSchema, outputSchema,
     * businessOutcomes, idempotent }]
     *
     * @property operations
     * @for Integrationconnector
     * @public
     */
    @attr() operations;
}
