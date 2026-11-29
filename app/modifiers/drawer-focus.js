/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { registerDestructor } from '@ember/destroyable';

/**
 * The elements a keyboard user can reach inside a drawer.
 *
 * @property FOCUSABLE
 * @type String
 * @final
 */
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a drawer while it is open (design system §11): focus moves in when it opens, Tab and
 * Shift+Tab wrap around its first and last control, Esc closes it, and focus returns to the control that was
 * focused before it opened. While `active` is false the modifier does nothing.
 *
 * Usage: `<aside {{drawer-focus active=this.sidebar.isPhoneOpen onClose=this.sidebar.close}}>`
 *
 * @class DrawerFocusModifier
 * @namespace Prometheus.Modifiers
 * @extends Modifier
 */
export default class DrawerFocusModifier extends Modifier {

    /**
     * The drawer element, set on the first run.
     *
     * @property element
     * @type HTMLElement
     * @for DrawerFocusModifier
     * @private
     */
    element = null;

    /**
     * Whether the drawer was active on the last run.
     *
     * @property wasActive
     * @type Boolean
     * @for DrawerFocusModifier
     * @private
     */
    wasActive = false;

    /**
     * The control that had focus before the drawer opened.
     *
     * @property opener
     * @type HTMLElement
     * @for DrawerFocusModifier
     * @private
     */
    opener = null;

    /**
     * The close callback of the last run.
     *
     * @property onClose
     * @type Function
     * @for DrawerFocusModifier
     * @private
     */
    onClose = null;

    /**
     * Listens for keys on the document, so Esc works wherever focus sits, and stops when the element goes away.
     *
     * @method constructor
     * @param {Object} owner
     * @param {Object} args
     * @public
     */
    constructor(owner, args) {
        super(owner, args);
        document.addEventListener('keydown', this.handleKeydown);
        registerDestructor(this, () => document.removeEventListener('keydown', this.handleKeydown));
    }

    /**
     * Moves focus in when the drawer opens and back to the opener when it closes.
     *
     * @method modify
     * @param {HTMLElement} element
     * @param {Array} positional
     * @param {Object} named `active` and `onClose`
     * @public
     */
    modify(element, positional, { active, onClose }) {
        this.element = element;
        this.onClose = onClose;
        if (active && !this.wasActive) {
            this.opener = element.ownerDocument.activeElement;
            this.focusables()[0]?.focus();
        } else if (!active && this.wasActive) {
            let opener = this.opener;
            this.opener = null;
            if (opener?.isConnected) {
                opener.focus();
            }
        }
        this.wasActive = Boolean(active);
    }

    /**
     * The visible, reachable controls (a hidden one, such as the close button on a wide screen, is skipped) inside the drawer.
     *
     * @method focusables
     * @return {Array}
     * @private
     */
    focusables() {
        return [...this.element.querySelectorAll(FOCUSABLE)].filter((el) => el.getAttribute('aria-disabled') !== 'true' && el.getClientRects().length > 0);
    }

    /**
     * Esc closes the open drawer; Tab wraps at its ends and pulls stray focus back in.
     *
     * @method handleKeydown
     * @param {KeyboardEvent} event
     * @private
     */
    handleKeydown = (event) => {
        if (!this.wasActive || !this.element) {
            return;
        }
        if (event.key === 'Escape') {
            // An Esc another overlay (a dropdown, a modal) already handled must not also close the drawer.
            if (!event.defaultPrevented) {
                this.onClose?.();
            }
            return;
        }
        if (event.key !== 'Tab') {
            return;
        }
        let items = this.focusables();
        if (items.length === 0) {
            return;
        }
        let first = items[0];
        let last = items[items.length - 1];
        let current = this.element.ownerDocument.activeElement;
        if (!this.element.contains(current)) {
            event.preventDefault();
            first.focus();
        } else if (event.shiftKey && current === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && current === last) {
            event.preventDefault();
            first.focus();
        }
    };
}
