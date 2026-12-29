/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { inject as service } from '@ember/service';

/**
 * Shows the preview of an expression tree in Workflow::ExpressionEditor: the sample the person edits and the value
 * the tree gives for it, or the error and the node it is at. It evaluates nothing itself: the editor does and hands
 * the outcome in.
 *
 * @class ExpressionPreview
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {String} sample the sample's JSON text
 * @argument {Boolean} sampleInvalid the sample is not a JSON object
 * @argument {Object} outcome `{ ok, value, type, text }` or `{ ok: false, code, path }` of utils/transform/preview; none when the tree is not valid
 * @argument {Function} onSample called with the sample text after each edit
 */
export default class ExpressionPreviewComponent extends Component {
    @service intl;

    /**
     * @property errorText
     * @type String the error code, with the JSON path of its node
     */
    get errorText() {
        let { code, path } = this.args.outcome;
        return this.intl.t(`components.expressionEditor.preview.${path ? 'error' : 'errorRoot'}`, { code, path });
    }

    /**
     * @method inputSample
     * @param {Event} event
     */
    @action inputSample(event) {
        this.args.onSample?.(event.target.value);
    }
}
