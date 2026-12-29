/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { expressionOf } from 'prometheus/utils/workflow/node-config';
import { isCustomExpression, isExpression } from 'prometheus/utils/workflow/value-map';

const PATH_VALUE = /^\{([^{}\s]+)\}$/;

/**
 * One input of a connector action: its title, required marker and description, and a switch between taking the
 * value from a field of the trigger (saved as `{path}`), typing a fixed value and mapping values (saved as a
 * `valueMap` expression) or writing an expression of the transform language (saved as `{ expr: tree }`).
 *
 * @class InputRow
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {Object} property { name, title, description, type, required }, from the operation's input schema
 * @argument {String} value the saved value
 * @argument {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @argument {Array} variables the names of the values earlier transform steps compute, read as `vars.<name>`
 * @argument {String} error the message of a required input left empty
 * @argument {Array} issuetypes the Issuetype records a value map's our side picks from
 * @argument {Integrationconnection} connection the step's connection, for the remote choices
 * @argument {String} operation the step's operation name
 * @argument {Object} inputs the step's inputs, the remote choices' context is read from
 * @argument {Boolean} locked
 * @argument {Function} onChange called with the new value
 */
export default class InputRowComponent extends Component {
    @service intl;

    /**
     * The mode the user switched to; until then the saved value decides
     *
     * @property picked
     * @type String
     * @private
     */
    @tracked picked = null;

    /**
     * `map` for a saved value map, `expression` for any other expression (or when it was picked), `field` for a saved `{path}`, else `fixed`
     *
     * @property mode
     * @type String
     * @public
     */
    get mode() {
        if (this.picked) {
            return this.picked;
        }
        if (isExpression(this.args.value)) {
            return isCustomExpression(this.args.value) ? 'expression' : 'map';
        }
        return PATH_VALUE.test(String(this.args.value ?? '')) ? 'field' : 'fixed';
    }

    /**
     * @property modeOptions
     * @type Array
     * @public
     */
    get modeOptions() {
        return ['field', 'fixed', 'map', 'expression'].map(value => ({ value, label: this.intl.t(`views.app.workflow.config.inputMode_${value}`) }));
    }

    /**
     * @property pathOptions
     * @type Array
     * @public
     */
    get pathOptions() {
        return (this.args.payloadFields ?? []).map(({ path }) => ({ label: path, value: path }));
    }

    /**
     * The payload path of a saved `{path}`, with a stand-in when the trigger no longer has it
     *
     * @property selectedPath
     * @type Object
     * @public
     */
    get selectedPath() {
        let path = isExpression(this.args.value) ? null : PATH_VALUE.exec(String(this.args.value ?? ''))?.[1];
        return path ? this.pathOptions.find(option => option.value === path) ?? { label: path, value: path } : null;
    }

    /**
     * The text of the fixed value; a `{path}` is not shown there
     *
     * @property fixedValue
     * @type String
     * @public
     */
    get fixedValue() {
        let value = isExpression(this.args.value) ? '' : String(this.args.value ?? '');
        return PATH_VALUE.test(value) ? '' : value;
    }

    /**
     * The fixed value is typed into the text, so it goes to the draft
     *
     * @property fixedValue
     * @type String
     * @public
     */
    set fixedValue(value) {
        this.args.onChange(value);
    }

    /**
     * The expression tree of the saved value, for the editor; none while no expression is saved
     *
     * @property tree
     * @type *
     * @public
     */
    get tree() {
        return isExpression(this.args.value) ? this.args.value.expr : null;
    }

    /**
     * The payload paths, and the step values (`vars.*`) when the flow has them, the expression may read
     *
     * @property expressionFields
     * @type Array
     * @public
     */
    get expressionFields() {
        return [...(this.args.payloadFields ?? []).map(({ path }) => path), ...(this.args.variables ?? []).map(name => `vars.${name}`)];
    }

    /**
     * @property dataField
     * @type String
     * @public
     */
    get dataField() {
        return `workflownode.config.inputs.${this.args.property.name}`;
    }

    /**
     * @method pickMode
     * @param {String} mode
     * @public
     */
    @action pickMode(mode) {
        if (this.args.locked || mode === this.mode) {
            return;
        }
        this.picked = mode;
        this.args.onChange('');
    }

    /**
     * Opens the tree of a value map in the expression editor, as it is
     *
     * @method editAsExpression
     * @public
     */
    @action editAsExpression() {
        if (!this.args.locked) {
            this.picked = 'expression';
        }
    }

    /**
     * @method changeTree
     * @param {*} tree
     * @public
     */
    @action changeTree(tree) {
        this.args.onChange({ expr: tree });
    }

    /**
     * @method pickFixed
     * @param {Object} option
     * @public
     */
    @action pickFixed(option) {
        this.args.onChange(option?.value ?? '');
    }

    /**
     * @method pickPath
     * @param {Object} option
     * @public
     */
    @action pickPath(option) {
        this.args.onChange(option?.value ? expressionOf(option.value) : '');
    }
}
