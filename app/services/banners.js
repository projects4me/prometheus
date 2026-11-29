/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * How serious each kind is; a more serious banner is shown before a less serious one.
 *
 * @property SEVERITY
 * @type {Object}
 * @final
 */
const SEVERITY = { info: 0, warn: 1, err: 2 };

/**
 * Map a kind onto `warn`, `info` or `err`. Anything else is `warn`.
 *
 * @method bannerKind
 * @param {String} kind
 * @return {String}
 */
export function bannerKind(kind) {
    return Object.hasOwn(SEVERITY, kind) ? kind : 'warn';
}

let nextId = 0;

/**
 * One banner in the list. Its fields are tracked, so `update()` changes the banner on screen in place.
 *
 * @class BannerMessage
 * @namespace Prometheus.Services
 */
export class BannerMessage {
    /**
     * @property id
     * @type {String}
     */
    id = `banner-${++nextId}`;

    @tracked kind = 'warn';
    @tracked text = '';
    @tracked actions = [];
    @tracked dismissible = true;

    /**
     * @constructor
     * @param {BannersService} owner The service that lists it
     * @param {Object} options See BannersService.show
     */
    constructor(owner, options) {
        this._owner = owner;
        this.key = options.key;
        this._assign(options);
    }

    /**
     * Change the banner in place; an option that is left out is kept.
     *
     * @method update
     * @param {Object} options See BannersService.show
     * @return {BannerMessage} this
     */
    update(options) {
        this._assign({
            kind: this.kind,
            text: this.text,
            actions: this.actions,
            dismissible: this.dismissible,
            ...options
        });
        this._owner.restore(this);
        return this;
    }

    /**
     * @method _assign
     * @param {Object} options See BannersService.show
     * @private
     */
    _assign({ kind = 'warn', text = '', actions = [], dismissible = true } = {}) {
        this.kind = bannerKind(kind);
        this.text = String(text ?? '');
        this.actions = (actions ?? []).filter((item) => item?.label && item?.onAction).slice(0, 2);
        this.dismissible = dismissible !== false;
    }

    /**
     * Take the banner off the screen. It can be shown again.
     *
     * @method dismiss
     */
    dismiss() {
        this._owner.dismiss(this);
    }
}

/**
 * The banners waiting to show. `AppUi::BannerHost` draws the current one: one banner at a time, the most
 * serious first, and among equals the newest. The others wait and show when it leaves. Callers post through
 * `show()`, never by rendering `AppUi::Banner` themselves.
 *
 * @class BannersService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class BannersService extends Service {
    /**
     * Every banner that has not left, oldest first.
     *
     * @property items
     * @type {Array<BannerMessage>}
     */
    @tracked items = [];

    _closedKeys = new Set();

    /**
     * The banner on screen: the most serious, the newest of equals.
     *
     * @property current
     * @type {BannerMessage|undefined}
     */
    get current() {
        return this.items.reduce(
            (best, item) => (!best || SEVERITY[item.kind] >= SEVERITY[best.kind] ? item : best),
            undefined
        );
    }

    /**
     * Show a banner. Empty text shows nothing and returns null, and so does a banner whose `key` the user
     * already closed in this session.
     *
     * @method show
     * @param {Object} options
     * @param {String} [options.kind='warn'] warn, info or err
     * @param {String} options.text One or two sentences; always shown as text, never as markup
     * @param {Array<{label: String, onAction: Function}>} [options.actions] Up to two buttons, labels already
     *  translated. A banner stays until the handler dismisses it (`banner.dismiss()`) or the user closes it.
     * @param {Boolean} [options.dismissible=true] Whether it has a close button
     * @param {String} [options.key] Names the banner; once the user closes it, it is not shown again this session
     * @return {BannerMessage|null}
     */
    @action
    show(options = {}) {
        if (options.text === undefined || options.text === null || String(options.text).trim() === '') {
            return null;
        }
        if (options.key && this._closedKeys.has(options.key)) {
            return null;
        }
        let banner = new BannerMessage(this, options);
        this.items = [...this.items, banner];
        return banner;
    }

    /**
     * Put a banner that already left back on the list, so an `update()` after it left is still seen.
     *
     * @method restore
     * @param {BannerMessage} banner
     */
    restore(banner) {
        if (!this.items.includes(banner)) {
            this.items = [...this.items, banner];
        }
    }

    /**
     * Take a banner off the screen; one that already left is ignored.
     *
     * @method dismiss
     * @param {BannerMessage} banner
     */
    @action
    dismiss(banner) {
        if (this.items.includes(banner)) {
            this.items = this.items.filter((item) => item !== banner);
        }
    }

    /**
     * The user closed the banner: take it off, and keep a banner with a `key` from coming back this session.
     *
     * @method close
     * @param {BannerMessage} banner
     */
    @action
    close(banner) {
        if (banner.key) {
            this._closedKeys.add(banner.key);
        }
        this.dismiss(banner);
    }

    /**
     * Take every banner off the screen.
     *
     * @method clear
     */
    @action
    clear() {
        this.items = [];
    }
}
