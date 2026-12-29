/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const CONCAT = { concat: [{ field: 'issue.subject' }, ' (', { field: 'issue.number' }, ')'] };
const TABLE = { valueMap: [{ field: 'issue.status' }, { open: 'Opened', closed: 'Closed' }, 'Unknown'] };
const WRONG = { concat: ['Done: ', true] };

/**
 * The Workflow::ExpressionEditor demo of the Component Library: a valid tree, one with a value table (an object) and one with a wrong argument type.
 *
 * @class DeveloperDemosExpressionEditorComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosExpressionEditorComponent extends Component {
    fields = ['issue.subject', 'issue.number', 'issue.status', 'issue.estimate', 'vars.title'];

    @tracked value = CONCAT;
    @tracked table = TABLE;
    @tracked wrong = WRONG;

    /**
     * @property json
     * @type String the first editor's tree
     */
    get json() {
        return JSON.stringify(this.value, null, 2);
    }

    /**
     * Logs @onChange and keeps the tree.
     *
     * @method change
     * @param {Object} log the entry's event log
     * @param {String} property the tracked property to set
     * @param {*} tree
     * @param {Boolean} valid
     */
    @action
    change(log, property, tree, valid) {
        log.log('onChange', { tree, valid });
        this[property] = tree;
    }

    /**
     * Brings the demo back to its start.
     *
     * @method reset
     */
    @action
    reset() {
        this.value = CONCAT;
        this.table = TABLE;
        this.wrong = WRONG;
    }
}
