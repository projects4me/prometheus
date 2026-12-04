/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Derives what the Docs save status shows from the collab connection. It knows nothing of the connection itself.
 *
 * @module utils/docs/save-status
 */

/**
 * The state the save status shows: `offline` while the connection is not open, else `unsaved` while the server
 * reports that Gaia refuses the saves, else `saving` while the provider has unsynced changes, else `saved`.
 *
 * @method deriveSaveStatus
 * @param {Object} input
 * @param {String} input.connection The doc-collab status: `connecting`, `connected`, `closed` or `unavailable`
 * @param {Number} input.unsyncedChanges The provider's count of changes the server has not taken
 * @param {String|null} input.unsavedSince When the server's saving failed, from its `unsaved` message
 * @return {{state: String, since: String|null}}
 * @public
 */
export function deriveSaveStatus({ connection, unsyncedChanges = 0, unsavedSince = null }) {
  if (connection !== 'connected') {
    return { state: 'offline', since: null };
  }
  if (unsavedSince) {
    return { state: 'unsaved', since: unsavedSince };
  }
  if (unsyncedChanges > 0) {
    return { state: 'saving', since: null };
  }
  return { state: 'saved', since: null };
}
