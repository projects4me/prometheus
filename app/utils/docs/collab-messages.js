/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Stateless messages of the docs collab server (hermes/collab README,
 * "Client messages"). Each one travels as a JSON string. This module parses
 * the ones the server sends and builds the ones the client sends; it knows
 * nothing of the connection.
 *
 * @module utils/docs/collab-messages
 */

/**
 * Message types the server sends. Anything else is ignored.
 *
 * @property SERVER_MESSAGE_TYPES
 * @type Array
 * @public
 */
export const SERVER_MESSAGE_TYPES = Object.freeze([
    'schema',
    'access',
    'deleted',
    'unsaved',
    'saved',
    'restored',
    'version.named',
    'version.failed',
    'restore.result',
    'suggestion.refused',
]);

/**
 * Longest version name the server takes, after trimming.
 *
 * @property VERSION_NAME_MAX_LENGTH
 * @type Number
 * @public
 */
export const VERSION_NAME_MAX_LENGTH = 200;

/**
 * Parses one stateless payload from the server.
 *
 * @method parseCollabMessage
 * @param {*} payload The raw stateless payload (a JSON string)
 * @return {Object|null} The message object, or null when the payload is not
 *   JSON, not an object with a string `type`, or of an unknown type
 * @public
 */
export function parseCollabMessage(payload) {
    if (typeof payload !== 'string') {
        return null;
    }
    let message;
    try {
        message = JSON.parse(payload);
    } catch {
        return null;
    }
    if (message === null || typeof message !== 'object' || Array.isArray(message)) {
        return null;
    }
    if (typeof message.type !== 'string' || !SERVER_MESSAGE_TYPES.includes(message.type)) {
        return null;
    }
    return message;
}

/**
 * Trims a version name and checks its length.
 *
 * @method normalizeVersionName
 * @param {*} name
 * @return {String|null} The trimmed name, or null when it is not a string or
 *   is empty or longer than VERSION_NAME_MAX_LENGTH once trimmed
 * @public
 */
export function normalizeVersionName(name) {
    if (typeof name !== 'string') {
        return null;
    }
    let trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > VERSION_NAME_MAX_LENGTH) {
        return null;
    }
    return trimmed;
}

/**
 * Builds a `version.name` message.
 *
 * @method versionNameMessage
 * @param {String} name An already normalized name
 * @return {String}
 * @public
 */
export function versionNameMessage(name) {
    return JSON.stringify({ type: 'version.name', name });
}

/**
 * Builds a `restore` message.
 *
 * @method restoreMessage
 * @param {String} versionId
 * @param {String} ref The client-made id the reply echoes
 * @return {String}
 * @public
 */
export function restoreMessage(versionId, ref) {
    return JSON.stringify({ type: 'restore', versionId, ref });
}

/**
 * The most characters a rejection reason may have.
 *
 * @property DECISION_REASON_MAX_LENGTH
 * @type Number
 * @public
 */
export const DECISION_REASON_MAX_LENGTH = 500;

/**
 * Trims a rejection reason and cuts it to the limit.
 *
 * @method normalizeDecisionReason
 * @param {*} reason
 * @return {String|null} Null when there is nothing to send
 * @public
 */
export function normalizeDecisionReason(reason) {
    if (typeof reason !== 'string') {
        return null;
    }
    let trimmed = reason.trim().slice(0, DECISION_REASON_MAX_LENGTH);
    return trimmed === '' ? null : trimmed;
}

/**
 * Builds a `decision.reason` message.
 *
 * @method decisionReasonMessage
 * @param {String} suggestionId
 * @param {String} reason Already normalized
 * @return {String}
 * @public
 */
export function decisionReasonMessage(suggestionId, reason) {
    return JSON.stringify({ type: 'decision.reason', suggestionId, reason });
}

/**
 * A failed collab request; `code` is the server's failure code, or `timeout`,
 * `invalid` (checked before sending), `unavailable` (no open connection) or
 * `closed` (the connection dropped before the reply).
 *
 * @class CollabRequestError
 * @extends Error
 * @public
 */
export class CollabRequestError extends Error {
    constructor(code) {
        super(`Doc collab request failed: ${code}`);
        this.name = 'CollabRequestError';
        this.code = code;
    }
}
