/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { modifier } from 'ember-modifier';

/**
 * The characters each mask type allows, one character at a time
 *
 * @property MASKS
 * @type {Object}
 * @private
 */
const MASKS = {
    alpha: /[a-zA-Z\s]/,
    alphanumeric: /[a-zA-Z0-9\s]/,
    email: /[\w@\-.+]/,
};

/**
 * The slot characters of a format mask: 0 is a digit, a is a letter, * is any character. Every other
 * character of the mask is fixed.
 *
 * @property SLOTS
 * @type {Object}
 * @private
 */
const SLOTS = {
    0: /\d/,
    a: /[a-zA-Z]/,
    '*': /\S/,
};

/**
 * Tells a format mask (has fixed parts or slots, such as `00h 00m`) from a character mask name (`alpha`)
 *
 * @method isFormatMask
 * @param {String} mask
 * @return {Boolean}
 * @public
 */
export function isFormatMask(mask) {
    return typeof mask === 'string' && mask !== '' && !Object.hasOwn(MASKS, mask);
}

/**
 * Fits the characters into a format mask: fixed parts are added in front of the next character, a typed fixed
 * part is taken as that part, and a character the next slot does not accept is dropped.
 *
 * @method fitToFormat
 * @param {String} input
 * @param {String} mask
 * @return {Object} value, and rejected (true when a character was dropped)
 * @public
 */
export function fitToFormat(input, mask) {
    let value = '';
    let position = 0;
    let rejected = false;

    const fixed = new Set(Array.from(mask).filter((char) => SLOTS[char] === undefined));

    for (const char of input) {
        let consumed = false;
        while (position < mask.length && SLOTS[mask[position]] === undefined) {
            value += mask[position];
            position += 1;
            if (char === mask[position - 1]) {
                consumed = true;
                break;
            }
        }
        if (consumed) {
            continue;
        }
        if (position >= mask.length || !SLOTS[mask[position]].test(char)) {
            // A fixed part of the mask (left over from an edit in the middle) is not a rejected character
            if (!fixed.has(char)) {
                rejected = true;
            }
            continue;
        }
        value += char;
        position += 1;
    }
    return { value, rejected };
}

/**
 * The part of the mask still to type after the value, as the faint ghost behind the input
 *
 * @method maskRemainder
 * @param {String} mask
 * @param {String} value
 * @return {String}
 * @public
 */
export function maskRemainder(mask, value) {
    return mask.slice(Math.min(value.length, mask.length));
}

/**
 * Keeps only the characters the pattern allows
 *
 * @method filterValue
 * @param {String} value
 * @param {RegExp} pattern
 * @return {String}
 * @private
 */
function filterValue(value, pattern) {
    return Array.from(value)
        .filter((char) => pattern.test(char))
        .join('');
}

/**
 * Replaces the element's value, sets the caret and fires an input event so that the value binding follows.
 *
 * @method writeValue
 * @param {HTMLInputElement} element
 * @param {String} filtered
 * @param {Integer|null} caret
 * @private
 */
function writeValue(element, filtered, caret) {
    element.value = filtered;
    if (caret !== null) {
        try {
            element.setSelectionRange(caret, caret);
        } catch {
            // input types without selection support
        }
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * Removes the disallowed characters of a character mask, keeping the caret next to the characters it was after.
 *
 * @method applyFilter
 * @param {HTMLInputElement} element
 * @param {RegExp} pattern
 * @param {Function} onReject
 * @private
 */
function applyFilter(element, pattern, onReject) {
    const value = element.value ?? '';
    const filtered = filterValue(value, pattern);
    if (filtered === value) {
        return;
    }

    let caret = null;
    try {
        if (document.activeElement === element && element.selectionStart !== null) {
            caret = filterValue(value.slice(0, element.selectionStart), pattern).length;
        }
    } catch {
        // input types without selection support
    }

    onReject?.();
    writeValue(element, filtered, caret);
}

/**
 * Fits the element's value to a format mask and tells the caller when a character was rejected.
 *
 * @method applyFormat
 * @param {HTMLInputElement} element
 * @param {String} mask
 * @param {Function} onReject
 * @private
 */
function applyFormat(element, mask, onReject) {
    const value = element.value ?? '';
    const { value: fitted, rejected } = fitToFormat(value, mask);
    if (rejected) {
        onReject?.();
    }
    if (fitted !== value) {
        let caret = null;
        try {
            if (document.activeElement === element && element.selectionStart !== null) {
                caret = fitToFormat(value.slice(0, element.selectionStart), mask).value.length;
            }
        } catch {
            // input types without selection support
        }
        writeValue(element, fitted, caret);
    }
}

/**
 * This modifier will be called on the creation of input field to apply masking on it.
 * A character mask (`alpha`, `alphanumeric`, `email`) drops the characters it does not allow; a format mask
 * (`00h 00m`: 0 digit, a letter, * any, other characters fixed) also adds the fixed parts. Typed and pasted
 * characters that do not fit are rejected, and `onReject` is called so the field can say so.
 *
 * @namespace Prometheus.Modifiers
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default modifier((element, [maskType], { onReject } = {}) => {
    let apply;
    if (typeof maskType === 'string' && Object.hasOwn(MASKS, maskType)) {
        apply = () => applyFilter(element, MASKS[maskType], onReject);
        // A stored value is cleaned silently: no notice before the user typed anything
        applyFilter(element, MASKS[maskType], null);
    } else if (isFormatMask(maskType)) {
        // A stored value is left as it is (rewriting it would mark the form dirty on load)
        apply = () => applyFormat(element, maskType, onReject);
    } else {
        return;
    }

    element.addEventListener('input', apply);

    return () => {
        element.removeEventListener('input', apply);
    };
});
