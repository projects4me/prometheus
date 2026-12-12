/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Elements whose keys (Esc, arrows) belong to them, not to the panel around them
 *
 * @property FIELD_SELECTOR
 * @type String
 * @public
 */
export const FIELD_SELECTOR = 'input, textarea, select, [contenteditable="true"], .ember-power-select-trigger, [role="listbox"]';

/**
 * Whether a key event's target is in a field that handles its own keys
 *
 * @method isInField
 * @param {EventTarget|null} target
 * @return {Boolean}
 * @public
 */
export function isInField(target) {
    return Boolean(target?.closest?.(FIELD_SELECTOR));
}
