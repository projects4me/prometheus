/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { getOwner } from '@ember/owner';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import Format from 'prometheus/utils/data/format';
import { buildValueMap, duplicateFrom, readValueMap, treeError } from 'prometheus/utils/workflow/value-map';
import { fieldChoice } from 'prometheus/utils/workflow/node-config';

const ISSUE_TYPE = /^issue\.(type|typeId|issuetype|issuetypeId)$/i;
const PRIORITY = /(^|\.)priority$/i;
const STATUS = /(^|\.)(status|issuestatus)$/i;

/**
 * The table of a connector action input that maps values: a source field of the trigger, rows of our value and
 * their value, and a default. It keeps the rows in its own state (a row still without our value has no place in
 * the tree) and calls `@onChange` with the `{ expr }` tree the rows make.
 *
 * @class ValueMapTable
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {Object} property the input: { name, title, choices }
 * @argument {Object} value the saved `{ expr }` tree
 * @argument {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @argument {Object} connection the Integrationconnection record; with it, a source field that carries a remote choices
 *   marker (`options: { operation, field }`) lists its values in the left column
 * @argument {Array} issuetypes the Issuetype records our side picks from when the source is the issue type
 * @argument {Array} remoteOptions their side's choices from the connection, as [{ label, value }]; when given they
 *   replace the schema's enum
 * @argument {Array} fromOptions the choices of the left column, as [{ label, value }]; none = detected from the
 *   source field, or free text
 * @argument {Array} toOptions the choices of the right column and the default, as [{ label, value }] (issue types,
 *   priorities, statuses, members); none = their side's choices as above
 * @argument {String} fromTitle the left column's heading, default "Our value"
 * @argument {String} toTitle the right column's heading, default "Their value"
 * @argument {Boolean} locked
 * @argument {Function} onChange called with the new tree, or '' while no source is picked
 */
export default class ValueMapTableComponent extends Component {
    @service intl;

    @tracked source = '';
    @tracked rows = [];
    @tracked fallback = '';

    constructor() {
        super(...arguments);
        let saved = readValueMap(this.args.value);
        if (saved) {
            this.source = saved.source;
            this.rows = saved.rows;
            this.fallback = saved.fallback;
        }
    }

    /**
     * What kind of values the source field holds: issuetype, priority, status, or text
     *
     * @property kind
     * @type String
     * @public
     */
    get kind() {
        if (ISSUE_TYPE.test(this.source)) {
            return 'issuetype';
        }
        return PRIORITY.test(this.source) ? 'priority' : STATUS.test(this.source) ? 'status' : 'text';
    }

    /**
     * The remote choices marker of the picked source field, if the connector lists its values
     *
     * @property marker
     * @type Object
     * @public
     */
    get marker() {
        let field = (this.args.payloadFields ?? []).find(entry => entry.path === this.source);
        return this.args.connection && field?.options ? field.options : null;
    }

    /**
     * The property the option loader reads the marker's field as
     *
     * @property markerProperty
     * @type Object
     * @public
     */
    get markerProperty() {
        return this.marker ? { name: this.marker.field, hasOptions: true } : null;
    }

    /**
     * Our side's options for the source's kind, as [{ label, value }]; empty for text
     *
     * @property ourOptions
     * @type Array
     * @public
     */
    get ourOptions() {
        if (this.args.fromOptions) {
            return this.args.fromOptions;
        }
        if (this.kind === 'issuetype') {
            return (this.args.issuetypes ?? []).map(type => ({ label: type.name, value: String(type.id) }));
        }
        if (this.kind === 'text') {
            return [];
        }
        let list = new Format(getOwner(this)).getTranslation(`views.app.issue.lists.${this.kind}`);
        return Object.entries(list || {}).map(([value, label]) => ({ value, label }));
    }

    /**
     * Their side's options: the schema's enum, as [{ label, value }]; empty for text
     *
     * @property theirOptions
     * @type Array
     * @public
     */
    get theirOptions() {
        if (this.args.toOptions) {
            return this.args.toOptions;
        }
        if (this.args.remoteOptions) {
            return this.args.remoteOptions;
        }
        return (this.args.property?.choices ?? []).map(value => ({ label: value, value }));
    }

    /**
     * The left column's heading
     *
     * @property fromLabel
     * @type String
     * @public
     */
    get fromLabel() {
        return this.args.fromTitle || this.intl.t('views.app.workflow.config.valueMapOurs');
    }

    /**
     * The right column's heading
     *
     * @property toLabel
     * @type String
     * @public
     */
    get toLabel() {
        return this.args.toTitle || this.intl.t('views.app.workflow.config.valueMapTheirs');
    }

    /**
     * @property sourceOptions
     * @type Array
     * @public
     */
    get sourceOptions() {
        return (this.args.payloadFields ?? []).map(fieldChoice);
    }

    /**
     * @property sourceSelected
     * @type Object
     * @public
     */
    get sourceSelected() {
        return this.source ? this.sourceOptions.find(option => option.value === this.source) ?? { label: this.source, value: this.source } : null;
    }

    /**
     * The rows with the option each side has picked; the list hands them back with the picks, which
     * `changeRows` drops
     *
     * @property entries
     * @type Array
     * @public
     */
    get entries() {
        return this.rows.map(row => ({
            ...row,
            ours: this.#selected(this.ourOptions, row.from),
            theirs: this.#selected(this.theirOptions, row.to)
        }));
    }

    /**
     * @property fallbackSelected
     * @type Object
     * @public
     */
    get fallbackSelected() {
        return this.#selected(this.theirOptions, this.fallback);
    }

    /**
     * @property newRow
     * @type Object
     * @public
     */
    get newRow() {
        return { from: '', to: '' };
    }

    /**
     * The message under the table: a value used in two rows, or the validator's refusal of the tree
     *
     * @property error
     * @type String
     * @public
     */
    get error() {
        let duplicate = duplicateFrom(this.rows);
        if (duplicate !== null) {
            return this.intl.t('views.app.workflow.config.valueMapDuplicate');
        }
        let tree = buildValueMap({ source: this.source, rows: this.rows, fallback: this.fallback });
        return tree ? treeError(tree) : null;
    }

    #selected(options, value) {
        let text = String(value ?? '');
        return text === '' ? null : options.find(option => String(option.value) === text) ?? { label: text, value: text };
    }

    #textOf(entry) {
        return typeof entry === 'string' ? entry : entry?.target ? entry.target.value : entry?.value ?? '';
    }

    #emit() {
        if (duplicateFrom(this.rows)) {
            return;
        }
        this.args.onChange(buildValueMap({ source: this.source, rows: this.rows, fallback: this.fallback }));
    }

    /**
     * @method pickSource
     * @param {Object} option
     * @public
     */
    @action pickSource(option) {
        if (!this.args.locked) {
            let changed = (option?.value ?? '') !== this.source;
            this.source = option?.value ?? '';
            if (changed && !this.args.fromOptions) {
                // our values belong to the old field's kind (caller-given choices don't depend on it)
                this.rows = this.rows.map(row => ({ ...row, from: '' }));
            }
            this.#emit();
        }
    }

    /**
     * @method changeRows
     * @param {Array} rows
     * @public
     */
    @action changeRows(rows) {
        this.rows = rows.map(({ from, to }) => ({ from, to }));
        this.#emit();
    }

    /**
     * Sets one side of one row, from a picked option or a typed value
     *
     * @method setSide
     * @param {Function} set the list's setter for the row
     * @param {String} key from or to
     * @param {Object|String} entry the option, the input event or the text
     * @public
     */
    @action setSide(set, key, entry) {
        set(key, this.#textOf(entry));
    }

    /**
     * @method pickFallback
     * @param {Object|String} entry
     * @public
     */
    @action pickFallback(entry) {
        if (!this.args.locked) {
            this.fallback = this.#textOf(entry);
            this.#emit();
        }
    }
}
