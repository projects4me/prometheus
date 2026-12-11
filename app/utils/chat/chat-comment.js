/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Saves a message on a chat room (a comment with relatedTo chatrooms). A message that is not saved is dropped
 * from the store, so a retry starts clean.
 *
 * @method createChatComment
 * @param {Object} store The Ember Data store
 * @param {String} roomId
 * @param {String} contents
 * @param {Array} mentionedIssues
 * @returns {Promise<Object>} The saved comment
 */
export async function createChatComment(store, roomId, contents, mentionedIssues) {
    let comment = store.createRecord('comment', { relatedId: roomId, relatedTo: 'chatrooms', comment: contents });
    try {
        return await comment.save({ adapterOptions: { mentionedIssues } });
    } catch (error) {
        if (comment.isNew) {
            comment.unloadRecord();
        }
        throw error;
    }
}

/**
 * Whether Gaia answered that the thing to create already exists
 *
 * @method isConflict
 * @param {Object} error
 * @returns {Boolean}
 */
export function isConflict(error) {
    return String(error?.errors?.[0]?.status ?? error?.status) === '409';
}
