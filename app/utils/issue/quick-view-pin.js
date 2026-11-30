/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The browser key of the user's pinned-or-floating quick view choice
 *
 * @property PIN_KEY
 * @type String
 * @public
 */
export const PIN_KEY = 'issue-quick-view-pinned';

/**
 * Reads the stored pin choice; false when nothing is stored or the storage is unavailable
 *
 * @method loadPinned
 * @return {Boolean}
 * @public
 */
export function loadPinned() {
    try {
        return window.localStorage.getItem(PIN_KEY) === 'true';
    } catch {
        return false;
    }
}

/**
 * Stores the pin choice; when the storage is unavailable the choice lasts until reload
 *
 * @method savePinned
 * @param {Boolean} pinned
 * @public
 */
export function savePinned(pinned) {
    try {
        window.localStorage.setItem(PIN_KEY, String(pinned));
    } catch {
        // storage unavailable
    }
}
