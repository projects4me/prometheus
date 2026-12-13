/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { modifier } from 'ember-modifier';
import { toastKind } from 'prometheus/services/toasts';

/**
 * How long a toast stays when nothing else is said, in milliseconds.
 *
 * @property DEFAULT_DURATION
 * @type {Number}
 * @final
 */
export const DEFAULT_DURATION = 5000;

const ICONS = { ok: 'check-circle', err: 'times-circle', info: 'info-circle' };

/**
 * One floating message: an icon for its kind, one sentence, at most one action and a close button.
 * It leaves by itself after `@duration` (the timer pauses while the pointer or focus is on it), except
 * an error or a toast with an action, which stays until it is closed. The text is always shown as text.
 *
 * Render toasts through the toasts service (`AppUi::ToastHost` draws them), not directly.
 *
 * @class AppUiToast
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiToastComponent extends Component {
    /**
     * ok, err or info
     *
     * @property kind
     * @type {String}
     */
    get kind() {
        return toastKind(this.args.kind ?? 'ok');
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

    get hasAction() {
        return Boolean(this.args.actionLabel && this.args.onAction);
    }

    /**
     * Milliseconds before the toast leaves by itself, or 0 when it stays until closed.
     *
     * @property dismissAfter
     * @type {Number}
     */
    get dismissAfter() {
        if (this.kind === 'err' || this.hasAction) {
            return 0;
        }
        let duration = Number(this.args.duration ?? DEFAULT_DURATION);
        return Number.isFinite(duration) && duration > 0 ? duration : 0;
    }

    /**
     * Counts down `dismissAfter`, paused while the pointer is over the toast or focus is in it. A new text
     * or duration restarts it.
     *
     * @property autoDismiss
     * @type {Function}
     * @private
     */
    autoDismiss = modifier((element, [after, text]) => {
        if (!after || !text) {
            return undefined;
        }
        let remaining = after;
        let startedAt = 0;
        let timer = null;
        // A restart (new text or duration) can happen while the user is on the toast: start paused then.
        let hovered = element.matches(':hover');
        let focused = element.contains(document.activeElement);

        let start = () => {
            if (timer || hovered || focused) {
                return;
            }
            startedAt = Date.now();
            timer = setTimeout(() => {
                timer = null;
                this.close();
            }, remaining);
        };
        let pause = () => {
            if (timer) {
                clearTimeout(timer);
                timer = null;
                remaining = Math.max(0, remaining - (Date.now() - startedAt));
            }
        };
        let onEnter = () => { hovered = true; pause(); };
        let onLeave = () => { hovered = false; start(); };
        let onFocusIn = () => { focused = true; pause(); };
        let onFocusOut = (event) => {
            if (!element.contains(event.relatedTarget)) {
                focused = false;
                start();
            }
        };

        element.addEventListener('mouseenter', onEnter);
        element.addEventListener('mouseleave', onLeave);
        element.addEventListener('focusin', onFocusIn);
        element.addEventListener('focusout', onFocusOut);
        start();

        return () => {
            clearTimeout(timer);
            element.removeEventListener('mouseenter', onEnter);
            element.removeEventListener('mouseleave', onLeave);
            element.removeEventListener('focusin', onFocusIn);
            element.removeEventListener('focusout', onFocusOut);
        };
    });

    /**
     * Copy the reference to the clipboard; the text stays selectable when the clipboard is not available.
     *
     * @method copyReference
     */
    @action
    async copyReference() {
        try {
            await navigator.clipboard.writeText(String(this.args.reference));
        } catch {
            // the reference is shown as selectable text, so the user can still copy it by hand
        }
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
     * Leave, then run the action, so a throwing or slow action can't leave it up or run it twice.
     *
     * @method runAction
     */
    @action
    runAction() {
        let onAction = this.args.onAction;
        this.close();
        onAction?.();
    }
}
