import { module, test } from 'qunit';
import * as Y from 'yjs';
import {
  canMoveNote,
  countNotes,
  groupNotes,
  readNotes,
  setNoteState,
} from 'prometheus/utils/docs/review-notes';

function addNote(ydoc, id, fields) {
  let entry = new Y.Map();
  ydoc.getMap('notes').set(id, entry);
  Object.entries(fields).forEach(([key, value]) => entry.set(key, value));
}

function docWithNotes() {
  let ydoc = new Y.Doc();
  addNote(ydoc, 'n_b', { blockId: 'b1', text: 'Second', severity: 'info', state: 'open', requestId: '7', createdAt: '2026-12-05T10:00:02Z' });
  addNote(ydoc, 'n_a', { blockId: 'b2', text: 'First', severity: 'warning', state: 'orphaned', requestId: '7', quote: { from: 1, to: 3 }, createdAt: '2026-12-05T10:00:01Z' });
  addNote(ydoc, 'n_c', { blockId: 'b3', text: 'Third', severity: 'odd', state: 'resolved', requestId: '8', createdAt: '2026-12-05T10:00:03Z' });
  return ydoc;
}

module('Unit | Utility | docs/review-notes', function () {
  test('reads the notes oldest first, with a known severity and a valid quote', function (assert) {
    let notes = readNotes(docWithNotes());
    assert.deepEqual(notes.map((note) => note.id), ['n_a', 'n_b', 'n_c']);
    assert.deepEqual(notes[0].quote, { from: 1, to: 3 });
    assert.strictEqual(notes[1].quote, null);
    assert.strictEqual(notes[2].severity, 'info', 'an unknown severity reads as info');
    assert.deepEqual(readNotes(null), []);
  });

  test('groups open, orphaned and closed notes', function (assert) {
    let groups = groupNotes(readNotes(docWithNotes()));
    assert.deepEqual(groups.open.map((note) => note.id), ['n_b']);
    assert.deepEqual(groups.orphaned.map((note) => note.id), ['n_a']);
    assert.deepEqual(groups.closed.map((note) => note.id), ['n_c']);
  });

  test('counts the notes of one request', function (assert) {
    let notes = readNotes(docWithNotes());
    assert.strictEqual(countNotes(notes, '7'), 2);
    assert.strictEqual(countNotes(notes, 8), 1);
    assert.strictEqual(countNotes(notes, '9'), 0);
  });

  test('a person resolves or dismisses an open note and clears an orphaned one', function (assert) {
    assert.true(canMoveNote('open', 'resolved'));
    assert.true(canMoveNote('open', 'dismissed'));
    assert.true(canMoveNote('orphaned', 'dismissed'));
    assert.false(canMoveNote('orphaned', 'resolved'));
    assert.false(canMoveNote('resolved', 'dismissed'));
    assert.false(canMoveNote('open', 'orphaned'));
  });

  test('sets the state of a note only when the move is allowed', function (assert) {
    let ydoc = docWithNotes();
    let notes = ydoc.getMap('notes');
    assert.true(setNoteState(ydoc, 'n_b', 'resolved'));
    assert.strictEqual(notes.get('n_b').get('state'), 'resolved');
    assert.false(setNoteState(ydoc, 'n_a', 'resolved'), 'an orphaned note is not resolved');
    assert.true(setNoteState(ydoc, 'n_a', 'dismissed'));
    assert.strictEqual(notes.get('n_a').get('state'), 'dismissed');
    assert.false(setNoteState(ydoc, 'n_c', 'dismissed'), 'a closed note stays as it is');
    assert.false(setNoteState(ydoc, 'n_missing', 'dismissed'));
    assert.strictEqual(notes.size, 3, 'no note is deleted');
  });

  test('a note without a state is open and can be resolved', function (assert) {
    let ydoc = new Y.Doc();
    addNote(ydoc, 'n_x', { blockId: 'b1', text: 'No state', severity: 'info' });
    assert.strictEqual(readNotes(ydoc)[0].state, 'open');
    assert.true(setNoteState(ydoc, 'n_x', 'resolved'));
    assert.strictEqual(ydoc.getMap('notes').get('n_x').get('state'), 'resolved');
  });
});
