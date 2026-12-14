/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

/**
 * A list of rows a step setting holds, each drawn by the caller's block, with a remove button per row and an
 * add button. It owns the list edits only; what a row holds and how it is drawn is the block's.
 *
 * @class MappingList
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {Array} rows the rows, as objects
 * @argument {Object} newRow the row Add appends
 * @argument {String} name the setting's name, for selectors
 * @argument {String} addLabel the add button's title
 * @argument {String} removeLabel the remove button's title
 * @argument {Boolean} locked
 * @argument {Function} onChange called with the new list
 * @yield {Object} the row
 * @yield {Function} set called with (key, value) to change the row's key
 */
export default class MappingListComponent extends Component {
    /**
     * The rows with their position
     *
     * @property entries
     * @type Array
     * @public
     */
    get entries() {
        let list = Array.isArray(this.args.rows) ? this.args.rows : [];
        return list.map((row, index) => ({ index, row }));
    }

    /**
     * Changes one key of one row
     *
     * @method set
     * @param {Number} index
     * @param {String} key
     * @param {*} value
     * @public
     */
    @action set(index, key, value) {
        if (this.args.locked) {
            return;
        }
        let list = [...(this.args.rows ?? [])];
        list[index] = { ...list[index], [key]: value };
        this.args.onChange(list);
    }

    /**
     * @method add
     * @public
     */
    @action add() {
        if (!this.args.locked) {
            this.args.onChange([...(this.args.rows ?? []), { ...(this.args.newRow ?? {}) }]);
        }
    }

    /**
     * @method remove
     * @param {Number} index
     * @public
     */
    @action remove(index) {
        if (!this.args.locked) {
            this.args.onChange((this.args.rows ?? []).filter((row, at) => at !== index));
        }
    }
}
