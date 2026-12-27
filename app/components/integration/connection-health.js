/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

const VARIANTS = { active: 'success', needs_attention: 'warning', paused: 'default', disabled: 'danger' };

/**
 * The Health box of the connection page: status, circuit, failure streak and openings. It reads the record, so it
 * follows every save and reload.
 *
 * @class IntegrationConnectionHealthComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 *
 * @param {Integrationconnection} connection
 * @param {String} circuit closed, open or half-open (see `circuitView`)
 */
export default class IntegrationConnectionHealthComponent extends Component {
    get variant() {
        return VARIANTS[this.args.connection.status] ?? 'default';
    }
}
