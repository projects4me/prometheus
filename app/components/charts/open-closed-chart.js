/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * This component is used to render open close projects/issues chart.
 *
 * @class ChartsOpenClosedChartComponent
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class ChartsOpenClosedChartComponent extends Component {

    /**
     * Reads a colour token from the page, so the ring follows the light and dark themes. Falls back to the token
     * reference itself where there is no document to read.
     *
     * @method token
     * @param {String} name
     * @return {String}
     */
    token(name) {
        let value = typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return value || `var(${name})`;
    }

    /**
     * This function prepare and returns the data that will be used to populate
     * the chart.
     *
     * @method get
     * @public
     */
    get data() {
        let closed = Number(this.args.closedCount ?? 0);
        let open = Number(this.args.openCount ?? 0);
        let labels = ['closed', 'open'];
        let colors = [this.token('--p4m-color-success'), this.token('--p4m-color-info')];
        let bothZero = closed === 0 && open === 0;

        let segmentValues = bothZero ? [1, 1] : [closed, open];

        return {
            labels,
            datasets: [{
                data: segmentValues,
                backgroundColor: colors,
                ...(bothZero ? { displayValues: [0, 0] } : {}),
            }],
        };
    }
}
