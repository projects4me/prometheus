/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { modifier } from 'ember-modifier';

/**
 * Calls the function once the element is inserted and again whenever the key changes. The call is made in a
 * microtask, outside the render, so the function may read and set tracked state.
 *
 * Usage: `<div {{run-when-changed this.load this.key}}>`
 *
 * @class RunWhenChanged
 * @namespace Prometheus.Modifiers
 */
export default modifier((element, [fn, key]) => {
    void key;
    queueMicrotask(() => fn());
});
