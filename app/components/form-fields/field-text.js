/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import FormFieldsComponent from "./form-fields";
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { isFormatMask, maskRemainder } from '../../modifiers/apply-mask';

/**
 * How long the "character not allowed" message stays in the message line, in milliseconds.
 *
 * @property MASK_NOTICE_MS
 * @type Integer
 * @private
 */
const MASK_NOTICE_MS = 2500;

/**
 * This is the checkbox field component.
 *
 * @class FieldText
 * @namespace Prometheus.Components
 * @extends FormField
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class FieldTextComponent extends FormFieldsComponent {

    @service intl;

    /**
     * True for a moment after the mask rejected a character
     *
     * @property maskRejected
     * @type Boolean
     * @for FieldText
     * @protected
     */
    @tracked maskRejected = false;

    noticeTimer = null;

    /**
     * The text of the reserved message line: the parent's message once the field was left, otherwise the mask's
     * "character not allowed" notice while it lasts.
     *
     * @property messageText
     * @type String
     * @for FieldText
     */
    get messageText() {
        if (this.isInvalid) {
            return this.args.message;
        }
        return this.maskRejected ? this.intl.t('components.fieldText.maskRejected') : '';
    }

    /**
     * True when the value is longer than the limit (the counter turns to the danger colour)
     *
     * @property isOverLength
     * @type Boolean
     * @for FieldText
     */
    get isOverLength() {
        return Boolean(this.args.length) && this.charLength > Number(this.args.length);
    }

    /**
     * The typed part and the rest of a format mask, drawn faintly behind the input; null without a format mask.
     *
     * @property maskGhost
     * @type Object
     * @for FieldText
     */
    get maskGhost() {
        if (!isFormatMask(this.args.mask)) {
            return null;
        }
        const typed = this.value ?? '';
        return { typed, rest: maskRemainder(this.args.mask, typed) };
    }

    /**
     * Called by the apply-mask modifier when it drops a character.
     *
     * @method onMaskReject
     */
    @action
    onMaskReject() {
        this.maskRejected = true;
        clearTimeout(this.noticeTimer);
        this.noticeTimer = setTimeout(() => {
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.maskRejected = false;
            }
        }, MASK_NOTICE_MS);
    }

    willDestroy() {
        super.willDestroy(...arguments);
        clearTimeout(this.noticeTimer);
    }

    /**
     * This property store length of input field's value
     *
     * @property
     * @type Integer
     * @for FieldText
     * @protected
     */
    length = 0;

    /**
     * This function calculate the length of input field's value
     *
     * @property
     * @type String
     * @for FieldText
     * @protected
     */
    get charLength() {
        if (this.value != undefined) {
            this.length = this.value.length;
        }
        return this.length;
    }

    /**
     * This function returns value
     *
     * @method get
     * @public
     */
    get value() {
        return this.args.value;
    }

    /**
     * This method returns focusIn function.
     * 
     * @method get
     */
    get focusIn() {
        return this.args.focusIn ?? (() => true);
    }
}