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
     * Whether this is the newest version of the connector's key
     *
     * @property latest
     * @for Integrationconnector
     * @public
     */
    @attr('boolean') latest;

    /**
     * The auth types the connector supports
     *
     * @property authTypes
     * @type String[]
     * @for Integrationconnector
     * @public
     */
    @attr() authTypes;

    /**
     * The fields of the connection form, `{ name, label, type, required, secret }`, in the connector's order
     *
     * @property configFields
     * @type Object[]
     * @for Integrationconnector
     * @public
     */
    @attr() configFields;

    /**
     * The scopes to grant on the remote side
     *
     * @property requiredScopes
     * @type String[]
     * @for Integrationconnector
     * @public
     */
    @attr() requiredScopes;

    /**
     * The inbound triggers, `{ eventType, payloadSchema }`; none means the connection has no webhook
     *
     * @property triggers
     * @type Object[]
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

    /**
     * The numbered remote-side steps to set up the webhook, as strings (connectors with triggers)
     *
     * @property webhookSetup
     * @for Integrationconnector
     * @public
     */
    @attr() webhookSetup;

    /**
     * Whether the connector lists the custom fields of its triggers' payloads for a connection (read through an
     * integrationfieldlist)
     *
     * @property customFields
     * @for Integrationconnector
     * @public
     */
    @attr('boolean') customFields;
}
