/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { registerDestructor } from '@ember/destroyable';

/**
 * Runs `setup(element)` once, when the element is inserted, and the function it returns when the element leaves.
 * A function-based modifier tears down and runs again whenever tracked state it happened to read changes; use this
 * one when the setup must not run again, e.g. `AppUi::Modal`, whose `showModal()` focuses a field whose focus
 * handlers read tracked state (aprom-5556).
 *
 * The destructor is registered before `setup` runs and calls the teardown only if `setup` returned a function, so
 * a `setup` that returns nothing, or throws, leaves no broken destructor behind.
 *
 * @class SetupOnceModifier
 * @namespace Prometheus.Modifiers
 * @extends Modifier
 */
export default class SetupOnceModifier extends Modifier {
    /**
     * @property installed
     * @type Boolean
     * @private
     */
    installed = false;

    /**
     * @method modify
     * @param {HTMLElement} element
     * @param {Array} positional `[setup]`, which returns the teardown
     * @public
     */
    modify(element, [setup]) {
        if (this.installed) {
            return;
        }
        this.installed = true;
        let teardown;
        registerDestructor(this, () => {
            if (typeof teardown === 'function') {
                teardown();
            }
        });
        teardown = setup(element);
    }
}
