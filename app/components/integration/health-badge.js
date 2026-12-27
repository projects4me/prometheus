/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

const VARIANTS = { active: 'success', needs_attention: 'warning', paused: 'default', disabled: 'danger' };

/**
 * The health of an integration connection as one tag: the variant and label follow its status, a small danger dot
 * shows when its circuit is open, and a connection the system disabled after repeated failures says so in a tooltip.
 *
 * @class IntegrationHealthBadgeComponent
 * @namespace Prometheus.Components.Integration
 * @extends Glimmer.Component
 *
 * @param {String} status active, needs_attention, paused or disabled
 * @param {String} circuitState closed or open
 * @param {String} disabledReason circuit when the system disabled the connection
 */
export default class IntegrationHealthBadgeComponent extends Component {
    /**
     * The status in use, an unknown one counts as paused
     *
     * @property status
     * @type String
     */
    get status() {
        return Object.hasOwn(VARIANTS, this.args.status) ? this.args.status : 'paused';
    }

    get variant() {
        return VARIANTS[this.status];
    }

    get circuitOpen() {
        return this.args.circuitState === 'open';
    }

    get systemDisabled() {
        return this.status === 'disabled' && this.args.disabledReason === 'circuit';
    }
}
