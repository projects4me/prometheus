import { click, currentURL, fillIn, find, getContext, settled, visit, waitFor } from '@ember/test-helpers';
import { setDocassistScenario, advanceDocassist } from 'prometheus/mirage/helpers/docassist-scenario';
import steps from '../steps';

const CONTENT = '[data-test-docs-editor] [contenteditable]';
const POPOVER = '[data-test-ask-clio-popover]';

/** The text range of the first block of the editor that includes the text */
function blockRange(editor, text) {
  let range = null;
  editor.state.doc.forEach((node, offset) => {
    if (!range && node.textContent.includes(text)) {
      range = { from: offset + 1, to: offset + node.nodeSize - 1 };
    }
  });
  return range;
}

const CHIP = '[data-test-docs-assist-status]';

export const given = function () {
  return [
    {
      'Clio answers requests with the scenario "$scenario"': (assert) =>
        async function (scenario) {
          setDocassistScenario(server, scenario, 10);
          assert.ok(true, `scenario ${scenario}`);
        },
    },
    {
      'User selects the text of the blocks "$first" to "$last"': (assert) =>
        async function (first, last) {
          await waitFor(CONTENT);
          let editor = find(CONTENT).editor;
          let from = blockRange(editor, first).from;
          let to = blockRange(editor, last).to;
          editor.chain().focus().setTextSelection({ from, to }).run();
          await settled();
          assert.ok(true, 'the blocks are selected');
        },
    },
    {
      'User places the cursor in the editor': (assert) =>
        async function () {
          await waitFor(CONTENT);
          find(CONTENT).editor.chain().focus('start').run();
          await settled();
          assert.ok(true, 'cursor placed');
        },
    },
  ];
};

export const when = function () {
  return [
    {
      'Clio moves the request to "$status"': (assert) =>
        async function (status) {
          advanceDocassist(server, server.db.docassists[0].id, status);
          assert.ok(true, `request ${status}`);
        },
    },
    {
      'The Clio status is polled': (assert) =>
        async function () {
          await getContext().owner.lookup('service:poll-scheduler').run();
          await settled();
          assert.ok(true, 'status polled');
        },
    },
    {
      'Clio fails the request with the reason "$reason"': (assert) =>
        async function (reason) {
          advanceDocassist(server, server.db.docassists[0].id, 'failed', reason);
          assert.ok(true, 'request failed');
        },
    },
    {
      'User reloads the doc': (assert) =>
        async function () {
          let url = currentURL();
          await visit('/');
          await visit(url);
          assert.ok(true, 'doc reloaded');
        },
    },
    {
      'User dismisses the status chip': (assert) =>
        async function () {
          await click('[data-test-docs-assist-dismiss]');
          assert.ok(true, 'chip dismissed');
        },
    },
    {
      'User opens Ask Clio': (assert) =>
        async function () {
          await click('[data-test-docs-ask-clio]');
          assert.dom(POPOVER).exists();
        },
    },
    {
      'The Ask Clio popover is titled "$title"': (assert) =>
        async function (title) {
          assert.dom('[data-test-ask-clio-title]').hasText(title);
        },
    },
    {
      'User types the prompt "$prompt"': (assert) =>
        async function (prompt) {
          await fillIn(`${POPOVER} textarea`, prompt);
          assert.ok(true, 'prompt typed');
        },
    },
    {
      'User sends the prompt': (assert) =>
        async function () {
          await click('[data-test-ask-clio-submit]');
          assert.ok(true, 'sent');
        },
    },
    {
      'User chooses Review': (assert) =>
        async function () {
          await click('[data-test-docs-review]');
          assert.ok(true, 'clicked Review');
        },
    },
  ];
};

export const then = function () {
  return [
    {
      'Ask cannot be sent while the prompt is empty': (assert) =>
        async function () {
          assert.dom('[data-test-ask-clio-submit]').isDisabled();
        },
    },
    {
      'Gaia holds one Docassist of kind "$kind" with the prompt "$prompt" and the blocks "$ids"':
        (assert) =>
          async function (kind, prompt, ids) {
            let rows = server.db.docassists;
            assert.strictEqual(rows.length, 1, 'one request');
            assert.strictEqual(rows[0].kind, kind);
            assert.strictEqual(rows[0].prompt ?? '', prompt);
            assert.deepEqual(rows[0].blockIds, ids ? ids.split(',') : []);
          },
    },
    {
      'Gaia holds one Docassist of kind "$kind" with no prompt and no blocks': (assert) =>
        async function (kind) {
          let rows = server.db.docassists;
          assert.strictEqual(rows.length, 1, 'one request');
          assert.strictEqual(rows[0].kind, kind);
          assert.notOk(rows[0].prompt);
          assert.deepEqual(rows[0].blockIds, []);
        },
    },
    {
      'Gaia holds one Docassist of kind "$kind" with the prompt "$prompt" and no blocks':
        (assert) =>
          async function (kind, prompt) {
            let rows = server.db.docassists;
            assert.strictEqual(rows.length, 1, 'one request');
            assert.strictEqual(rows[0].kind, kind);
            assert.strictEqual(rows[0].prompt, prompt);
            assert.deepEqual(rows[0].blockIds, []);
          },
    },
    {
      'The Ask Clio popover is closed': (assert) =>
        async function () {
          assert.dom(POPOVER).doesNotExist();
        },
    },
    {
      'The status chip is "$state" and says "$text"': (assert) =>
        async function (state, text) {
          await waitFor(`[data-test-docs-assist-status="${state}"]`);
          assert.dom(CHIP).hasText(text);
        },
    },
    {
      'Clio status polling stops': (assert) =>
        async function () {
          // an open request polls every few ms: stop it and let a poll in flight land, so none is started or
          // flushed while the app and its store are torn down
          getContext().owner.lookup('service:doc-assist').unwatch();
          await settled();
          assert.ok(true, 'polling stopped');
        },
    },
    {
      'The status chip has no dismiss button': (assert) =>
        async function () {
          assert.dom('[data-test-docs-assist-dismiss]').doesNotExist();
        },
    },
    {
      'The toolbar shows no status chip': (assert) =>
        async function () {
          await settled();
          assert.dom(CHIP).doesNotExist();
        },
    },
    {
      'The page shows no refusal': (assert) =>
        async function () {
          assert.dom('[data-test-docs-clio-refusal]').doesNotExist();
        },
    },
    {
      'The refusal at the toolbar says "$message"': (assert) =>
        async function (message) {
          await settled();
          assert.dom('[data-test-docs-clio-refusal]').hasText(message);
        },
    },
    {
      'The toolbar has no Ask Clio and Review buttons': (assert) =>
        async function () {
          assert.dom('[data-test-docs-ask-clio]').doesNotExist();
          assert.dom('[data-test-docs-review]').doesNotExist();
        },
    },
  ];
};

export default function (assert) {
  return steps(assert);
}
