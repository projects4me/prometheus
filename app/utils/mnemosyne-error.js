/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The codes a failed Mnemosyne request is reported with.
 *
 * @property MNEMOSYNE_ERROR_CODES
 * @type {String[]}
 * @public
 */
export const MNEMOSYNE_ERROR_CODES = ['unauthorized', 'forbidden', 'not_found', 'unavailable', 'invalid'];

/**
 * A failed Mnemosyne request (see services/mnemosyne.js). The message carries
 * only the code: never a secret, a token or a response body.
 *
 * @class MnemosyneError
 * @extends Error
 * @public
 */
export class MnemosyneError extends Error {
    /**
     * @param {String} code one of MNEMOSYNE_ERROR_CODES
     * @param {Number|null} [status] the HTTP status, null for a network error or a check before sending
     */
    constructor(code, status = null) {
        super(`Mnemosyne request failed: ${code}`);
        this.name = 'MnemosyneError';
        this.code = code;
        this.status = status;
    }
}

/**
 * Maps an HTTP status of a failed Mnemosyne response to its error code.
 *
 * @method mnemosyneErrorCode
 * @param {Number} status the response status (not 2xx)
 * @return {String} the error code
 * @public
 */
export function mnemosyneErrorCode(status) {
    switch (status) {
        case 401:
            return 'unauthorized';
        case 403:
            return 'forbidden';
        case 404:
            return 'not_found';
        case 400:
        case 422:
            return 'invalid';
        default:
            // 5xx, 429 and anything else unexpected: the service can't serve the request now
            return 'unavailable';
    }
}
