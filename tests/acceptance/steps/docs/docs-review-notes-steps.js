import { click, find, getContext, settled, waitFor, waitUntil } from '@ember/test-helpers';
import * as Y from 'yjs';
import steps from '../steps';

const CONTENT = '[data-test-docs-editor] [contenteditable]';
const NOTE = (id) => `[data-test-docs-review-note="${id}"]`;

/** The Y.Doc of the open doc, once the collab connection has synced */
async function syncedYDoc() {
  let collab = getContext().owner.lookup('service:doc-collab');
  await waitUntil(() => collab.ydoc && collab.synced);
  return collab.ydoc;
}

/** Writes a note into the doc's Y.Map `notes` as the collab server does (contract §1.5) */
async function writeNote(id, fields) {
  let ydoc = await syncedYDoc();
  let entry = new Y.Map();
  ydoc.transact(() => {
    ydoc.getMap('notes').set(id, entry);
    Object.entries({
      source: 'agent',
      authorId: null,
      actedFor: null,
      requestId: null,
      createdAt: `2026-12-05T10:00:0${ydoc.getMap('notes').size}Z`,
      ...fields,
    }).forEach(([key, value]) => entry.set(key, value));
  }, 'server');
  await settled();
}

export const given = function () {
  return [
    {
      'Clio wrote the "$severity" note "$id" "$text" on the block "$blockId" quoting $from to $to': (assert) =>
        async function (severity, id, text, blockId, from, to) {
          await writeNote(id, { blockId, text, severity, state: 'open', quote: { from: Number(from), to: Number(to) } });
          assert.ok(true, `note ${id} written`);
        },
    },
    {
      'Clio wrote the "$severity" note "$id" "$text" on the block "$blockId"': (assert) =>
        async function (severity, id, text, blockId) {
          await writeNote(id, { blockId, text, severity, state: 'open', quote: null });
          assert.ok(true, `note ${id} written`);
        },
    },
    {
      'Clio wrote the orphaned note "$id" "$text"': (assert) =>
        async function (id, text) {
          await writeNote(id, { blockId: 'zzzzzzzzzzzz', text, severity: 'info', state: 'orphaned', quote: null });
          assert.ok(true, `orphaned note ${id} written`);
        },
    },
    {
      'Clio wrote the "$severity" note "$id" "$text" on the block "$blockId" for the Review': (assert) =>
        async function (severity, id, text, blockId) {
          await writeNote(id, { blockId, text, severity, state: 'open', quote: null, requestId: server.db.docassists[0].id });
          assert.ok(true, `note ${id} written for the Review`);
        },
    },
  ];
};

export const when = function () {
  return [
    {
      'User opens Review notes': (assert) =>
        async function () {
          await click('[data-test-docs-notes-toggle]');
          assert.ok(true, 'opened Review notes');
        },
    },
    {
      'User clicks the quoted text of the note "$id"': (assert) =>
        async function (id) {
          let quote = `${CONTENT} [data-test-note-quote="${id}"]`;
          await waitFor(quote);
          await click(quote);
          assert.ok(true, `clicked the quote of ${id}`);
        },
    },
    {
      'User resolves the note "$id"': (assert) =>
        async function (id) {
          await click(`${NOTE(id)} [data-test-docs-review-note-resolve]`);
          assert.ok(true, `resolved ${id}`);
        },
    },
    {
      'User dismisses the note "$id"': (assert) =>
        async function (id) {
          await click(`${NOTE(id)} [data-test-docs-review-note-dismiss]`);
          assert.ok(true, `dismissed ${id}`);
        },
    },
    {
      'User clears the note "$id"': (assert) =>
        async function (id) {
          await click(`${NOTE(id)} [data-test-docs-review-note-clear]`);
          assert.ok(true, `cleared ${id}`);
        },
    },
    {
      'User chooses Show notes on the status chip': (assert) =>
        async function () {
          await click('[data-test-docs-assist-show-notes]');
          assert.ok(true, 'clicked Show notes');
        },
    },
  ];
};

export const then = function () {
  return [
    {
      'The paper marks the block "$blockId" as "$severity"': (assert) =>
        async function (blockId, severity) {
          let block = `${CONTENT} [data-block-id="${blockId}"][data-test-note-block="${severity}"]`;
          await waitFor(block);
          assert.dom(block).exists();
        },
    },
    {
      'The paper underlines "$text" for the note "$id"': (assert) =>
        async function (text, id) {
          let quote = `${CONTENT} [data-test-note-quote="${id}"]`;
          await waitFor(quote);
          assert.dom(quote).hasText(text);
        },
    },
    {
      'The paper shows no note markers': (assert) =>
        async function () {
          await settled();
          assert.dom(`${CONTENT} [data-test-note-block]`).doesNotExist();
          assert.dom(`${CONTENT} [data-test-note-quote]`).doesNotExist();
        },
    },
    {
      'The Review notes button says "$text"': (assert) =>
        async function (text) {
          await settled();
          assert.dom('[data-test-docs-notes-toggle]').hasText(text);
        },
    },
    {
      'The "$group" notes are "$ids"': (assert) =>
        async function (group, ids) {
          await waitFor('[data-test-docs-review-notes]');
          let shown = [...find(`[data-test-docs-review-notes-group="${group}"]`)?.querySelectorAll('[data-test-docs-review-note]') ?? []]
            .map((element) => element.getAttribute('data-test-docs-review-note'));
          assert.deepEqual(shown, ids.split(',').map((id) => id.trim()));
        },
    },
    {
      'The list has no "$group" notes': (assert) =>
        async function (group) {
          await settled();
          assert.dom(`[data-test-docs-review-notes-group="${group}"]`).doesNotExist();
        },
    },
    {
      'The note "$id" says "$text" by "$byline"': (assert) =>
        async function (id, text, byline) {
          assert.dom(`${NOTE(id)} [data-test-docs-review-note-text]`).hasText(text);
          assert.dom(`${NOTE(id)} [data-test-docs-review-note-byline]`).hasText(byline);
        },
    },
    {
      'The note "$id" is selected': (assert) =>
        async function (id) {
          await waitFor(NOTE(id));
          assert.dom(NOTE(id)).hasAttribute('aria-current', 'true');
        },
    },
    {
      'The note "$id" is "$state" in the doc': (assert) =>
        async function (id, state) {
          let ydoc = await syncedYDoc();
          assert.strictEqual(ydoc.getMap('notes').get(id).get('state'), state);
        },
    },
    {
      'The Review notes list is empty': (assert) =>
        async function () {
          await waitFor('[data-test-docs-review-notes-empty]');
          assert.dom('[data-test-docs-review-notes-empty]').exists();
        },
    },
    {
      'The Review notes pane is open': (assert) =>
        async function () {
          await waitFor('[data-test-docs-review-notes]');
          assert.dom('[data-test-docs-review-notes]').exists();
        },
    },
  ];
};

export default function (assert) {
  return steps(assert);
}
