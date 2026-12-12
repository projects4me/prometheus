/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Reads a side panel's stored pin choice; false when there is no key, nothing is stored or the storage is
 * unavailable
 *
 * @method loadPinned
 * @param {String} key the browser key of the panel, e.g. issue-quick-view-pinned
 * @return {Boolean}
 * @public
 */
export function loadPinned(key) {
    if (!key) {
        return false;
    }
    try {
        return window.localStorage.getItem(key) === 'true';
    } catch {
        return false;
    }
}

/**
 * Stores a side panel's pin choice; without a key, or when the storage is unavailable, the choice lasts until reload
 *
 * @method savePinned
 * @param {String} key the browser key of the panel
 * @param {Boolean} pinned
 * @public
 */
export function savePinned(key, pinned) {
    if (!key) {
        return;
    }
    try {
        window.localStorage.setItem(key, String(pinned));
    } catch {
        // storage unavailable
    }
}
