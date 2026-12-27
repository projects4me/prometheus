/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The pure rules of the connection test: how often the row is re-read and when the page says it is slow or gives up.
 *
 * @module App.Workspace
 */

export const TEST_POLL_INTERVAL = 2000;
export const TEST_SLOW_AFTER = 5000;
export const TEST_GIVE_UP_AFTER = 60000;

/**
 * Where a test that is still queued stands after it has been waited for `waited` ms
 *
 * @method waitPhase
 * @param {Number} waited
 * @return {String} `running`, `slow` (after 5 s) or `gaveUp` (after 60 s)
 */
export function waitPhase(waited) {
    if (waited >= TEST_GIVE_UP_AFTER) {
        return 'gaveUp';
    }
    return waited >= TEST_SLOW_AFTER ? 'slow' : 'running';
}

/**
 * The missing scopes of a test row as a list. Gaia stores a JSON list in a text column; an array, a JSON string and
 * a comma list are all read, and anything else is none.
 *
 * @method parseScopes
 * @param {Array|String|null} value
 * @return {String[]}
 */
export function parseScopes(value) {
    let list = value;
    if (typeof value === 'string') {
        let text = value.trim();
        try {
            list = JSON.parse(text);
        } catch {
            list = text.split(',');
        }
    }
    if (!Array.isArray(list)) {
        return [];
    }
    return list.map((scope) => String(scope).trim()).filter(Boolean);
}
