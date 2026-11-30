/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';

const ICONS = {
    info: 'info-circle',
    warning: 'exclamation-triangle',
    danger: 'times-circle',
    success: 'check-circle'
};

/**
 * An inline message that belongs to a section: a form error summary, a warning inside a modal, a tip. It has a
 * tone (variant), an icon for it, an optional bold title, the message as the default block, optional actions in
 * the `actions` block and, when the page has it, a dismiss button (give `@onDismiss`).
 *
 * @class AppUiCallout
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiCalloutComponent extends Component {
    /**
     * info, warning, danger or success; anything else is info
     *
     * @property variant
     * @type {String}
     */
    get variant() {
        let variant = this.args.variant;
        return Object.hasOwn(ICONS, variant) ? variant : 'info';
    }

    get icon() {
        return ICONS[this.variant];
    }

    /**
     * Danger is announced at once (`alert`), the others politely (`status`).
     *
     * @property role
     * @type {String}
     */
    get role() {
        return this.variant === 'danger' ? 'alert' : 'status';
    }

    /**
     * @method dismiss
     */
    @action
    dismiss() {
        this.args.onDismiss?.();
    }
}
