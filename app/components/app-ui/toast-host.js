/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';
import { topmostModal } from 'prometheus/utils/ui/modal-stack';
import { createToastLayer, removeToastLayer } from 'prometheus/utils/ui/toast-layer';

/**
 * Draws the toasts service's list, bottom-right (bottom-centre on phones), newest at the bottom.
 * Rendered once, in the application template. It renders into the toast layer, which `AppUi::Modal`
 * moves into the open dialog so toasts stay visible and clickable above it.
 *
 * @class AppUiToastHost
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiToastHostComponent extends Component {
    @service toasts;

    /**
     * The element the toasts are rendered into.
     *
     * @property layer
     * @type {HTMLElement}
     */
    layer = createToastLayer(topmostModal());

    willDestroy() {
        super.willDestroy(...arguments);
        removeToastLayer(this.layer);
    }
}
