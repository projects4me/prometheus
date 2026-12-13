/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * The most toasts shown at once; the oldest leaves when another one arrives.
 *
 * @property MAX_TOASTS
 * @type {Number}
 * @final
 */
export const MAX_TOASTS = 3;

/**
 * The kinds a toast can have, and the names callers used with Messenger that map onto them.
 *
 * @property KINDS
 * @type {Object}
 * @final
 */
const KINDS = {
    ok: 'ok',
    success: 'ok',
    err: 'err',
    error: 'err',
    danger: 'err',
    info: 'info'
};

/**
 * Map a kind, or a Messenger type (`success`, `error`, `info`), onto `ok`, `err` or `info`. Anything else is `info`.
 *
 * @method toastKind
 * @param {String} kind
 * @return {String}
 */
export function toastKind(kind) {
    return KINDS[kind] ?? 'info';
}

let nextId = 0;

/**
 * One toast in the list. Its fields are tracked, so `update()` changes the toast on screen in place.
 *
 * @class ToastMessage
 * @namespace Prometheus.Services
 */
export class ToastMessage {
    /**
     * @property id
     * @type {String}
     */
    id = `toast-${++nextId}`;

    @tracked kind = 'ok';
    @tracked text = '';
    @tracked duration;
    @tracked actionLabel;
    @tracked onAction;
    @tracked reference;

    /**
     * @constructor
     * @param {ToastsService} owner The service that lists it
     * @param {Object} options See ToastsService.show
     */
    constructor(owner, options) {
        this._owner = owner;
        this._assign(options);
    }

    /**
     * Change the toast in place: a new kind, text, duration or action restarts its timer.
     *
     * @method update
     * @param {Object} options See ToastsService.show
     * @return {ToastMessage} this
     */
    update(options) {
        this._assign(options);
        this._owner.restore(this);
        return this;
    }

    /**
     * @method _assign
     * @param {Object} options See ToastsService.show
     * @private
     */
    _assign({ kind = 'ok', text = '', duration, actionLabel, onAction, reference } = {}) {
        this.kind = toastKind(kind);
        this.text = String(text ?? '');
        this.duration = duration;
        this.actionLabel = actionLabel;
        this.onAction = onAction;
        this.reference = reference ? String(reference) : undefined;
    }

    /**
     * Take the toast off the screen.
     *
     * @method dismiss
     */
    dismiss() {
        this._owner.dismiss(this);
    }
}

/**
 * The list of toasts on screen. `AppUi::ToastHost` draws it; callers post through `show()` (or the
 * `postToast` util), never by rendering `AppUi::Toast` themselves.
 *
 * @class ToastsService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class ToastsService extends Service {
    /**
     * The toasts on screen, oldest first.
     *
     * @property items
     * @type {Array<ToastMessage>}
     */
    @tracked items = [];

    /**
     * Show a toast. Empty text shows nothing and returns null.
     *
     * @method show
     * @param {Object} options
     * @param {String} [options.kind='ok'] ok, err or info (success, error and danger are accepted too)
     * @param {String} options.text One sentence; always shown as text, never as markup
     * @param {Number} [options.duration] Milliseconds before it leaves (default 5000); 0 keeps it. Error toasts and
     *  toasts with an action stay until they are closed.
     * @param {String} [options.actionLabel] The text of its one button (Undo, Retry), already translated
     * @param {Function} [options.onAction] Called when the button is clicked; the toast then leaves
     * @param {String} [options.reference] A reference to quote when reporting the problem (an API correlation id), shown as a copyable line
     * @return {ToastMessage|null}
     */
    @action
    show(options = {}) {
        if (options.text === undefined || options.text === null || String(options.text).trim() === '') {
            return null;
        }
        let toast = new ToastMessage(this, options);
        this.items = [...this.items, toast].slice(-MAX_TOASTS);
        return toast;
    }

    /**
     * Put a toast that already left (closed, or pushed out by newer ones) back on screen as the newest, so
     * an `update()` after it left is still seen. A toast on screen is left where it is.
     *
     * @method restore
     * @param {ToastMessage} toast
     */
    restore(toast) {
        if (!this.items.includes(toast)) {
            this.items = [...this.items, toast].slice(-MAX_TOASTS);
        }
    }

    /**
     * Take a toast off the screen; a toast that already left is ignored.
     *
     * @method dismiss
     * @param {ToastMessage} toast
     */
    @action
    dismiss(toast) {
        if (this.items.includes(toast)) {
            this.items = this.items.filter((item) => item !== toast);
        }
    }

    /**
     * Take every toast off the screen.
     *
     * @method clear
     */
    @action
    clear() {
        this.items = [];
    }
}
