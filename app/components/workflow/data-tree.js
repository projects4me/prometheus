/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * A JSON value as a key–value tree, shown exactly as Gaia returns it (masked secure values stay masked; the
 * UI never reveals them). Objects and arrays nest; scalars show as text.
 *
 * @class WorkflowDataTreeComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @param {*} value the value to show
 */
export default class WorkflowDataTreeComponent extends Component {
    /**
     * The entries of an object or array value: { key, value, nested, text }
     *
     * @property entries
     * @type Array
     */
    get entries() {
        let value = this.args.value;
        if (value === null || typeof value !== 'object') {
            return [];
        }
        return Object.entries(value).map(([key, child]) => {
            let nested = child !== null && typeof child === 'object' && Object.keys(child).length > 0;
            return { key, value: child, nested, text: nested ? '' : this._text(child) };
        });
    }

    /**
     * Whether the value is a scalar (or empty) shown as one text
     *
     * @property isScalar
     * @type Boolean
     */
    get isScalar() {
        return this.args.value === null || typeof this.args.value !== 'object';
    }

    /**
     * @property scalarText
     * @type String
     */
    get scalarText() {
        return this._text(this.args.value);
    }

    /**
     * @method _text
     * @param {*} value
     * @return {String}
     * @private
     */
    _text(value) {
        if (value === null || value === undefined) {
            return 'null';
        }
        if (typeof value === 'object') {
            return Array.isArray(value) ? '[]' : '{}';
        }
        return String(value);
    }
}
