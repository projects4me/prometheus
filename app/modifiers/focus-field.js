/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';

const CONTROL_SELECTOR = [
    'input:not([disabled]):not([readonly])',
    'textarea:not([disabled]):not([readonly])',
    'select:not([disabled])',
    '.field-select__control [tabindex]:not([tabindex="-1"])'
].join(', ');

/**
 * Moves keyboard focus to the interactive form control inside a `[data-field="..."]` wrapper
 * scoped to the element this modifier is attached to. Watches a `{ field, seq }` request object
 * so repeated submissions targeting the same invalid field still re-focus it.
 *
 * @example
 *   <div {{focus-field this.focusRequest}}>
 *
 * @class FocusFieldModifier
 * @namespace Prometheus.Modifiers
 * @extends Modifier
 */
export default class FocusFieldModifier extends Modifier {
    /**
     * Last handled focus request reference, so unrelated re-renders do not steal focus.
     *
     * @property lastRequest
     * @type Object|null
     * @private
     */
    lastRequest = null;

    /**
     * @method modify
     * @param {Element} element
     * @param {Array} positional
     * @public
     */
    modify(element, [request]) {
        if (!request || request === this.lastRequest || !request.field) {
            return;
        }
        this.lastRequest = request;

        let container = Array.from(element.querySelectorAll('[data-field]'))
            .find((node) => node.getAttribute('data-field') === request.field);
        let target = container?.querySelector(CONTROL_SELECTOR);
        target?.focus();
    }
}
