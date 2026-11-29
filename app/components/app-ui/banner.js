/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { bannerKind } from 'prometheus/services/banners';

const ICONS = { warn: 'exclamation-triangle', info: 'info-circle', err: 'times-circle' };

/**
 * One floating message about an ongoing condition: an icon for its kind, one or two sentences, up to two
 * action buttons and a close button. It stays until the user acts or closes it. The text is always shown as text.
 *
 * Render banners through the banners service (`AppUi::BannerHost` draws them), not directly.
 *
 * @class AppUiBanner
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiBannerComponent extends Component {
    /**
     * warn, info or err
     *
     * @property kind
     * @type {String}
     */
    get kind() {
        return bannerKind(this.args.kind ?? 'warn');
    }

    /**
     * The message as plain text: a SafeString is turned back into its string, so markup in it shows as text.
     *
     * @property text
     * @type {String}
     */
    get text() {
        return String(this.args.text ?? '');
    }

    get icon() {
        return ICONS[this.kind];
    }

    /**
     * Errors are announced at once (`alert`), the others politely (`status`).
     *
     * @property role
     * @type {String}
     */
    get role() {
        return this.kind === 'err' ? 'alert' : 'status';
    }

    /**
     * At most two buttons, each with a label and a handler.
     *
     * @property buttons
     * @type {Array}
     */
    get buttons() {
        return (this.args.actions ?? []).filter((item) => item?.label && item?.onAction).slice(0, 2);
    }

    /**
     * @property dismissible
     * @type {Boolean}
     */
    get dismissible() {
        return this.args.dismissible !== false;
    }

    /**
     * @method close
     */
    @action
    close() {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.args.onClose?.();
    }

    /**
     * Run the button's handler. The handler decides whether the banner leaves (`banner.dismiss()`), so a
     * failed action can keep it up with a new text.
     *
     * @method runAction
     * @param {Object} item The action
     */
    @action
    runAction(item) {
        item.onAction();
    }
}
