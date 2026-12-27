/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The integrationinbox model: one webhook a connection received, written by Gaia and read-only here
 *
 * @class Integrationinbox
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class IntegrationinboxModel extends Model {
    /**
     * @property connectionId
     * @for Integrationinbox
     * @public
     */
    @attr('string') connectionId;

    /**
     * @property eventType
     * @for Integrationinbox
     * @public
     */
    @attr('string') eventType;

    /**
     * The remote system's id of the delivery
     *
     * @property deliveryId
     * @for Integrationinbox
     * @public
     */
    @attr('string') deliveryId;

    /**
     * received, processed or dropped
     *
     * @property status
     * @for Integrationinbox
     * @public
     */
    @attr('string') status;

    /**
     * @property receivedAt
     * @for Integrationinbox
     * @public
     */
    @attr('string') receivedAt;
}
