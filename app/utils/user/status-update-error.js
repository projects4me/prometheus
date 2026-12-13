/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The message of a failed account-status update: the backend's own text when it sent one, else the given fallback.
 *
 * @method statusUpdateErrorMessage
 * @param {Object} error
 * @param {String} fallback The text shown when the error has no message of its own
 * @returns {String}
 */
export function statusUpdateErrorMessage(error, fallback) {
    if (typeof error?.errors === 'string' && error.errors) {
        return error.errors;
    }

    if (typeof error?.message === 'string' && error.message && error.message !== 'Adapter operation failed') {
        return error.message;
    }

    return fallback;
}
