/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

const MAX_CAPABILITIES = 4;

/**
 * One connector of the catalog as a choice: name, version, what it can do and the auth types it supports. The whole
 * card is one button. Data in (`@connector`), event out (`@onSelect(connector)`).
 *
 * @class IntegrationConnectorCardComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 */
export default class IntegrationConnectorCardComponent extends Component {
    /**
     * The operations and triggers as tag labels, at most four
     *
     * @property capabilities
     * @type String[]
     */
    get capabilities() {
        return this.all.slice(0, MAX_CAPABILITIES);
    }

    /**
     * How many capabilities the tags leave out
     *
     * @property more
     * @type Number
     */
    get more() {
        return Math.max(0, this.all.length - MAX_CAPABILITIES);
    }

    /**
     * The supported auth types, comma separated
     *
     * @property authTypes
     * @type String
     */
    get authTypes() {
        return (this.args.connector?.authTypes ?? []).join(', ');
    }

    get all() {
        let connector = this.args.connector ?? {};
        return [...(connector.operations ?? []).map((operation) => operation.name), ...(connector.triggers ?? []).map((trigger) => trigger.eventType)];
    }
}
