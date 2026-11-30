/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

const VARIANTS = ['primary', 'default', 'info', 'success', 'warning', 'danger'];

/**
 * The bordered card of a page section: header, tools, body and footer blocks, with a variant line on top and collapsed, loading and error states.
 *
 * @class AppUiBoxComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiBoxComponent extends Component {
    /**
     * The variant line colour: primary (default), default, info, success, warning or danger.
     *
     * @property variant
     * @type String
     */
    get variant() {
        return VARIANTS.includes(this.args.variant) ? this.args.variant : 'primary';
    }
}
