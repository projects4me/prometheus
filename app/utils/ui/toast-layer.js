/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The element `AppUi::ToastHost` renders the toasts into, and its place in the page.
 *
 * `showModal()` makes everything outside the dialog inert, top-layer popovers included, so toasts in
 * `body` would show under an open dialog and their buttons could not be clicked. The layer is moved into
 * the topmost open dialog instead, and back into `body` when the last one closes. The layer is a plain
 * element the host renders into with `in-element`, so moving it never disturbs what Glimmer rendered.
 *
 * @class ToastLayer
 * @namespace Prometheus.Utils.Ui
 * @module Ui
 */

let layer = null;
let currentHost = null;

/**
 * Create the layer and put it in the topmost open dialog, or in `body`.
 *
 * @method createToastLayer
 * @param {Element|null} host The topmost open dialog, or null for `body`
 * @return {HTMLElement}
 * @for ToastLayer
 */
export function createToastLayer(host = null) {
    removeToastLayer(layer);
    layer = document.createElement('div');
    layer.className = 'app-ui-toast-host';
    layer.setAttribute('data-test-toast-host', '');
    placeToastLayer(host ?? currentHost);
    return layer;
}

/**
 * Move the layer into the given dialog, or into `body` for null. Called by `AppUi::Modal` whenever
 * the topmost open dialog changes; before the layer exists it only records the host.
 *
 * @method placeToastLayer
 * @param {Element|null} host The topmost open dialog, or null for `body`
 * @for ToastLayer
 */
export function placeToastLayer(host) {
    currentHost = host?.isConnected ? host : null;
    if (!layer) {
        return;
    }
    let target = currentHost || document.body;
    if (layer.parentNode !== target) {
        target.append(layer);
    }
}

/**
 * Take the layer out of the page when its host goes away.
 *
 * @method removeToastLayer
 * @param {HTMLElement|null} element The layer createToastLayer returned
 * @for ToastLayer
 */
export function removeToastLayer(element) {
    if (!element) {
        return;
    }
    element.remove();
    if (element === layer) {
        layer = null;
    }
}
