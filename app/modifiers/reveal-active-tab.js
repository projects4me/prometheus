/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { modifier } from 'ember-modifier';

/**
 * Scrolls a tab row sideways so its active tab (`aria-selected="true"`) is in view. Only the row scrolls, not the
 * page. It runs again whenever a positional argument (the active tab name) changes.
 *
 * @class RevealActiveTabModifier
 * @namespace Prometheus.Modifiers
 */
export default modifier(function revealActiveTab(list) {
    const active = list.querySelector('[aria-selected="true"]');
    if (!active || list.scrollWidth <= list.clientWidth) {
        return;
    }
    const left = active.offsetLeft - list.offsetLeft;
    const right = left + active.offsetWidth;
    if (left < list.scrollLeft) {
        list.scrollLeft = left;
    } else if (right > list.scrollLeft + list.clientWidth) {
        list.scrollLeft = right - list.clientWidth;
    }
});
