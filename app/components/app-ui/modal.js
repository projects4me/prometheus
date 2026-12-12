/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { guidFor } from '@ember/object/internals';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { buildWaiter } from '@ember/test-waiters';
import { cancelOpen, openInOrder, pushModal, removeModal, topmostModal } from 'prometheus/utils/ui/modal-stack';
import { placeToastLayer } from 'prometheus/utils/ui/toast-layer';

/**
 * Keeps `settled()` waiting from `dialog.close()` until the dialog's queued close event has run, so a test
 * never acts while a closed modal is still rendered.
 */
const closeWaiter = buildWaiter('app-ui/modal:close');

/**
 * Keep the toasts above the topmost open dialog (in the top layer with it), or back in `body` when none is open.
 *
 * @method placeFloatingFeedback
 * @private
 */
function placeFloatingFeedback() {
    let host = topmostModal();
    placeToastLayer(host);
}

const SIZES = ['sm', 'md', 'lg', 'xl'];

/**
 * A modal dialog on the native `<dialog>` element, opened with `showModal()` as soon as it is
 * rendered. Callers keep `{{#if this.showX}}` around it and clear the flag in `@onClose`;
 * removing it from the page closes it.
 *
 * `@confirm` decides whether the modal closes after Confirm is clicked: returning `true` closes
 * it, anything else leaves it open. When it returns a Promise the modal is busy until the
 * Promise settles: the buttons are disabled, Confirm shows a spinner and Esc and backdrop clicks
 * are ignored. It closes when the Promise resolves truthy and stays open, with its buttons
 * enabled again, when it resolves falsy or rejects.
 *
 * `@size` is `sm` (440px), `md` (600px, default), `lg` (880px) or `xl` (1120px). `@tone="danger"` makes it the
 * confirm dialog: Confirm turns red, `@text` says what will happen and `@typeName` keeps Confirm disabled until
 * that name is typed. A click on the backdrop closes the modal only while nothing has been typed in it.
 *
 * @class AppUiModal
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class AppUiModalComponent extends Component {

    /**
     * Whether a confirm returning a Promise is still running
     *
     * @property busy
     * @type Boolean
     * @public
     */
    @tracked busy = false;

    /**
     * What the user typed in the type-the-name field (`@typeName`)
     *
     * @property typed
     * @type String
     * @public
     */
    @tracked typed = '';

    /**
     * Whether anything was typed in the modal; a backdrop click then does nothing
     *
     * @property dirty
     * @type Boolean
     * @private
     */
    dirty = false;

    /**
     * The element that had focus before the modal opened; focus goes back to it on close
     *
     * @property opener
     * @type Element
     * @private
     */
    opener = null;

    /**
     * The test-waiter token held from requestClose() until the dialog's close event ran
     *
     * @property closeToken
     * @type Object
     * @private
     */
    closeToken = null;

    /**
     * The dialog element, set once it is on the page
     *
     * @property dialog
     * @type HTMLDialogElement
     * @private
     */
    dialog = null;

    /**
     * The element a pointer press started on, so a drag from the content that ends on the
     * backdrop does not close the modal
     *
     * @property pressTarget
     * @type Element
     * @private
     */
    pressTarget = null;

    /**
     * The root class list: `app-ui-modal`, its size (`sm`, `md`, `lg`, `xl`; default `md`), the danger tone and
     * the caller's `@containerClass`
     *
     * @property classes
     * @type String
     * @public
     */
    get classes() {
        let size = SIZES.includes(this.args.size) ? this.args.size : 'md';
        let list = ['app-ui-modal', `app-ui-modal--${size}`];
        if (this.isDanger) {
            list.push('app-ui-modal--danger');
        }
        if (this.args.containerClass) {
            list.push(this.args.containerClass);
        }
        return list.join(' ');
    }

    /**
     * Whether this is the confirm dialog (`@tone="danger"`)
     *
     * @property isDanger
     * @type Boolean
     * @public
     */
    get isDanger() {
        return this.args.tone === 'danger';
    }

    /**
     * Whether the name to type is required and not typed yet, which keeps Confirm disabled
     *
     * @property typeNameMissing
     * @type Boolean
     * @public
     */
    get typeNameMissing() {
        return Boolean(this.args.typeName) && this.typed.trim() !== String(this.args.typeName).trim();
    }

    /**
     * Id of the title, for `aria-labelledby`
     *
     * @property titleId
     * @type String
     * @public
     */
    get titleId() {
        return `${guidFor(this)}-title`;
    }

    /**
     * Open the dialog when it is rendered and wire Esc, backdrop clicks and closing. On teardown
     * the dialog leaves the stack without calling `@onClose`: the caller removed it. It runs once
     * per dialog element through `{{setup-once}}`, whatever tracked state the opening reads (aprom-5556).
     *
     * @method setupDialog
     * @param {HTMLDialogElement} dialog
     * @return {Function} the teardown
     * @private
     */
    setupDialog = (dialog) => {
        this.dialog = dialog;
        let onCancel = (event) => this.handleCancel(event);
        let onClose = () => this.handleClose();
        let onPointerDown = (event) => { this.pressTarget = event.target; };
        let onClick = (event) => this.handleBackdropClick(event);
        let onInput = () => { this.dirty = true; };

        dialog.addEventListener('cancel', onCancel);
        dialog.addEventListener('close', onClose);
        dialog.addEventListener('pointerdown', onPointerDown);
        dialog.addEventListener('click', onClick);
        dialog.addEventListener('input', onInput);

        // A modal nested in another opens after it, so it stacks above it
        openInOrder(dialog, () => {
            if (!dialog.open) {
                this.opener = document.activeElement;
                dialog.showModal();
            }
            pushModal(dialog);
            placeFloatingFeedback();
        });

        return () => {
            this.endCloseWait();
            dialog.removeEventListener('cancel', onCancel);
            dialog.removeEventListener('close', onClose);
            dialog.removeEventListener('pointerdown', onPointerDown);
            dialog.removeEventListener('click', onClick);
            dialog.removeEventListener('input', onInput);
            cancelOpen(dialog);
            if (dialog.open) {
                dialog.close();
            }
            removeModal(dialog);
            placeFloatingFeedback();
            this.restoreFocus();
            this.dialog = null;
        };
    };

    /**
     * Esc: close through the same path as Cancel, or not at all while busy
     *
     * @method handleCancel
     * @param {Event} event
     * @private
     */
    handleCancel(event) {
        event.preventDefault();
        this.requestClose();
    }

    /**
     * A click whose press and release are both on the dialog itself is a backdrop click: the
     * dialog fills the viewport and the visible box is its `.app-ui-modal__dialog` child.
     *
     * @method handleBackdropClick
     * @param {MouseEvent} event
     * @private
     */
    handleBackdropClick(event) {
        let startedOnBackdrop = this.pressTarget === null || this.pressTarget === this.dialog;
        this.pressTarget = null;
        if (event.target === this.dialog && startedOnBackdrop && !this.dirty) {
            this.requestClose();
        }
    }

    /**
     * The dialog closed: leave the stack and tell the caller
     *
     * @method handleClose
     * @private
     */
    handleClose() {
        this.endCloseWait();
        if (this.dialog) {
            removeModal(this.dialog);
        }
        placeFloatingFeedback();
        this.restoreFocus();
        if (this._isGone()) {
            return;
        }
        this.busy = false;
        this.args.onClose?.();
    }

    /**
     * Keep what was typed for the type-the-name check
     *
     * @method setTyped
     * @param {Event} event
     * @public
     */
    @action
    setTyped(event) {
        this.typed = event.target.value;
    }

    /**
     * Return focus to the element that opened the modal, if it is still on the page
     *
     * @method restoreFocus
     * @private
     */
    restoreFocus() {
        let opener = this.opener;
        this.opener = null;
        if (opener?.isConnected && typeof opener.focus === 'function') {
            opener.focus();
        }
    }

    /**
     * Close the dialog unless a confirm is running; the close event then calls `@onClose`
     *
     * @method requestClose
     * @public
     */
    @action
    requestClose() {
        if (this.busy || this._isGone() || !this.dialog?.open) {
            return;
        }
        this.closeToken ??= closeWaiter.beginAsync();
        this.dialog.close();
    }

    /**
     * The close event ran (or the dialog was torn down): let `settled()` go on
     *
     * @method endCloseWait
     * @private
     */
    endCloseWait() {
        if (this.closeToken) {
            closeWaiter.endAsync(this.closeToken);
            this.closeToken = null;
        }
    }

    /**
     * The optional left footer button (`@leftLabel`, `@leftAction`): run its action, then close, unless the
     * action returns `false` (the caller keeps the modal open and closes it itself)
     *
     * @method onLeft
     * @public
     */
    @action
    onLeft() {
        if (this.busy) {
            return;
        }
        if (this.args.leftAction?.() === false) {
            return;
        }
        this.requestClose();
    }

    /**
     * Run `@confirm` and close, stay open or wait for its Promise
     *
     * @method onConfirm
     * @return {Promise|undefined}
     * @public
     */
    @action
    onConfirm() {
        if (this.busy || this.typeNameMissing || typeof this.args.confirm !== 'function') {
            return;
        }
        let result = this.args.confirm();
        if (result && typeof result.then === 'function') {
            this.busy = true;
            return Promise.resolve(result).then(
                (value) => this._settle(Boolean(value)),
                () => this._settle(false)
            );
        }
        if (result === true) {
            this.requestClose();
        }
    }

    /**
     * Finish a busy confirm: close when it succeeded, otherwise enable the buttons again.
     * The caller may already have removed the modal.
     *
     * @method _settle
     * @param {Boolean} succeeded Whether the confirm Promise resolved truthy
     * @private
     */
    _settle(succeeded) {
        if (this._isGone()) {
            return;
        }
        this.busy = false;
        if (succeeded) {
            this.requestClose();
        }
    }

    /**
     * Whether the component is being or has been torn down
     *
     * @method _isGone
     * @return {Boolean}
     * @private
     */
    _isGone() {
        return isDestroying(this) || isDestroyed(this);
    }
}
