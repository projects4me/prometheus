/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { htmlSafe } from '@ember/template';

const VARIANTS = ['default', 'done', 'danger', 'info'];

/**
 * A progress bar, 0 to 100. Out-of-range and non-numeric values are clamped, so the bar never overflows.
 *
 * @class AppUiStatTileProgressComponent
 * @namespace Prometheus.Components.AppUi.StatTile
 * @extends Glimmer.Component
 */
export default class AppUiStatTileProgressComponent extends Component {
    /**
     * @method variant
     * @return {String} default, done, danger or info
     */
    get variant() {
        return VARIANTS.includes(this.args.variant) ? this.args.variant : 'default';
    }

    /**
     * @method percent
     * @return {Number} the value clamped to 0..100
     */
    get percent() {
        let value = Number(this.args.value);
        return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0;
    }

    /**
     * @method barStyle
     * @return {SafeString}
     */
    get barStyle() {
        return htmlSafe(`width: ${this.percent}%`);
    }
}
