/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Clio's review notes of a doc (collab contract §1.5 `note`): each note is a Y.Map in the Y.Map `notes` of the
 * doc's Y.Doc, keyed by its id. The collab server writes them and orphans a note whose block is deleted; a person
 * resolves or dismisses a note by setting its `state`, nothing else. A note is never deleted from the map.
 */

/**
 * The name of the Y.Map that holds the notes.
 *
 * @property NOTES_MAP
 * @type String
 * @public
 */
export const NOTES_MAP = 'notes';

/**
 * The states of a note.
 *
 * @property NOTE_STATES
 * @type Object
 * @public
 */
export const NOTE_STATES = Object.freeze({
  open: 'open',
  resolved: 'resolved',
  dismissed: 'dismissed',
  orphaned: 'orphaned',
});

/**
 * The states a person may move a note to, by its current state: an open note is resolved or dismissed, an orphaned
 * note is cleared (dismissed).
 *
 * @property NOTE_TRANSITIONS
 * @type Object
 * @private
 */
const NOTE_TRANSITIONS = Object.freeze({
  [NOTE_STATES.open]: [NOTE_STATES.resolved, NOTE_STATES.dismissed],
  [NOTE_STATES.orphaned]: [NOTE_STATES.dismissed],
});

/**
 * The fields of one note as a plain object; null when the entry is not a note.
 *
 * @method toNote
 * @param {String} id
 * @param {Y.Map} entry
 * @return {Object|null}
 * @private
 */
function toNote(id, entry) {
  if (!entry || typeof entry.get !== 'function') {
    return null;
  }
  let quote = entry.get('quote');
  return {
    id,
    blockId: entry.get('blockId') ?? null,
    text: entry.get('text') ?? '',
    quote: quote && Number.isInteger(quote.from) && Number.isInteger(quote.to) ? { from: quote.from, to: quote.to } : null,
    severity: entry.get('severity') === 'warning' ? 'warning' : 'info',
    state: entry.get('state') ?? NOTE_STATES.open,
    authorId: entry.get('authorId') ?? null,
    actedFor: entry.get('actedFor') ?? null,
    requestId: entry.get('requestId') ?? null,
    createdAt: entry.get('createdAt') ?? '',
  };
}

/**
 * The notes of a doc, oldest first.
 *
 * @method readNotes
 * @param {Y.Doc|null} ydoc
 * @return {Array<Object>} `{id, blockId, text, quote, severity, state, authorId, actedFor, requestId, createdAt}`
 * @public
 */
export function readNotes(ydoc) {
  if (!ydoc) {
    return [];
  }
  let notes = [];
  ydoc.getMap(NOTES_MAP).forEach((entry, id) => {
    let note = toNote(id, entry);
    if (note) {
      notes.push(note);
    }
  });
  return notes.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) || a.id.localeCompare(b.id));
}

/**
 * The notes in the groups the list shows: open, orphaned, and closed (resolved or dismissed).
 *
 * @method groupNotes
 * @param {Array<Object>} notes
 * @return {{open: Array<Object>, orphaned: Array<Object>, closed: Array<Object>}}
 * @public
 */
export function groupNotes(notes) {
  let groups = { open: [], orphaned: [], closed: [] };
  notes.forEach((note) => {
    if (note.state === NOTE_STATES.open) {
      groups.open.push(note);
    } else if (note.state === NOTE_STATES.orphaned) {
      groups.orphaned.push(note);
    } else {
      groups.closed.push(note);
    }
  });
  return groups;
}

/**
 * Counts the notes of one Clio request.
 *
 * @method countNotes
 * @param {Array<Object>} notes
 * @param {String} requestId
 * @return {Number}
 * @public
 */
export function countNotes(notes, requestId) {
  let wanted = String(requestId);
  return notes.filter((note) => note.requestId !== null && String(note.requestId) === wanted).length;
}

/**
 * Whether a person may move a note from its state to another.
 *
 * @method canMoveNote
 * @param {String} from
 * @param {String} to
 * @return {Boolean}
 * @public
 */
export function canMoveNote(from, to) {
  return (NOTE_TRANSITIONS[from] ?? []).includes(to);
}

/**
 * Sets the state of a note in one transaction, when the move is allowed from its current state.
 *
 * @method setNoteState
 * @param {Y.Doc} ydoc
 * @param {String} id
 * @param {String} state `resolved` or `dismissed`
 * @return {Boolean} whether the state was set
 * @public
 */
export function setNoteState(ydoc, id, state) {
  let entry = ydoc?.getMap(NOTES_MAP).get(id);
  if (!entry || typeof entry.get !== 'function' || !canMoveNote(entry.get('state') ?? NOTE_STATES.open, state)) {
    return false;
  }
  ydoc.transact(() => entry.set('state', state));
  return true;
}
