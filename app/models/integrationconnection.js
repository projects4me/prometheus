/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * The integrationconnection model: a workspace's connection to an external system through one connector. Gaia
 * masks every response: `credentials` is `{ <name>: { isSet } }` and the webhook secret is never sent.
 *
 * @class Integrationconnection
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationconnectionModel extends Model {
    /**
     * @property workspaceId
     * @for Integrationconnection
     * @public
     */
    @attr('string') workspaceId;

    /**
     * The webhook path, in the create response only (connectors with triggers); never stored by the UI
     *
     * @property hookUrl
     * @for Integrationconnection
     * @public
     */
    @attr('string') hookUrl;

    /**
     * The webhook secret, in the create response only
     *
     * @property hookSecret
     * @for Integrationconnection
     * @public
     */
    @attr('string') hookSecret;

    /**
     * @property connectorKey
     * @for Integrationconnection
     * @public
     */
    @attr('string') connectorKey;

    /**
     * @property connectorVersion
     * @for Integrationconnection
     * @public
     */
    @attr('string') connectorVersion;

    /**
     * @property name
     * @for Integrationconnection
     * @public
     */
    @attr('string') name;

    /**
     * Non-secret settings of the connector
     *
     * @property config
     * @for Integrationconnection
     * @public
     */
    @attr() config;

    /**
     * Masked secrets: `{ <name>: { isSet } }`
     *
     * @property credentials
     * @for Integrationconnection
     * @public
     */
    @attr() credentials;

    /**
     * active, needs_attention, paused or disabled
     *
     * @property status
     * @for Integrationconnection
     * @public
     */
    @attr('string') status;

    /**
     * Why the connection is disabled (`circuit` when the system did it after repeated failures)
     *
     * @property disabledReason
     * @for Integrationconnection
     * @public
     */
    @attr('string') disabledReason;

    /**
     * When the connection was disabled
     *
     * @property disabledAt
     * @for Integrationconnection
     * @public
     */
    @attr('string') disabledAt;

    /**
     * Whether Gaia holds a webhook secret for the connection; absent from the response counts as set
     *
     * @property hookSet
     * @for Integrationconnection
     * @public
     */
    @attr() hookSet;

    /**
     * @property failureStreak
     * @for Integrationconnection
     * @public
     */
    @attr('number') failureStreak;

    /**
     * closed or open
     *
     * @property circuitState
     * @for Integrationconnection
     * @public
     */
    @attr('string') circuitState;

    /**
     * @property circuitOpenedAt
     * @for Integrationconnection
     * @public
     */
    @attr('string') circuitOpenedAt;

    /**
     * @property circuitRetryAt
     * @for Integrationconnection
     * @public
     */
    @attr('string') circuitRetryAt;

    /**
     * @property circuitOpenings
     * @for Integrationconnection
     * @public
     */
    @attr('number') circuitOpenings;

    /**
     * @property limits
     * @for Integrationconnection
     * @public
     */
    @attr() limits;

    /**
     * The limits this connection may override, from the resource meta: key to the value in effect, or
     * `{ value, source, unit, default, maximum }`
     *
     * @property effectiveLimits
     * @for Integrationconnection
     * @public
     */
    @attr() effectiveLimits;

    /**
     * @property ownerId
     * @for Integrationconnection
     * @public
     */
    @attr('string') ownerId;

    /**
     * @property serviceUserId
     * @for Integrationconnection
     * @public
     */
    @attr('string') serviceUserId;

    /**
     * @property dateCreated
     * @for Integrationconnection
     * @public
     */
    @attr('string') dateCreated;

    /**
     * @property createdUserName
     * @for Integrationconnection
     * @public
     */
    @attr('string') createdUserName;

    /**
     * @property dateModified
     * @for Integrationconnection
     * @public
     */
    @attr('string') dateModified;

    /**
     * @property modifiedUserName
     * @for Integrationconnection
     * @public
     */
    @attr('string') modifiedUserName;

    /**
     * @property workspace
     * @for Integrationconnection
     * @public
     */
    @belongsTo('workspace', { async: true, inverse: null }) workspace;

    /**
     * @property owner
     * @for Integrationconnection
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) owner;

    /**
     * @property serviceUser
     * @for Integrationconnection
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) serviceUser;
}
