import { find, settled, waitFor, waitUntil } from '@ember/test-helpers';
import { renderContent } from 'deltos';
import steps from '../steps';

const EDITOR = '[data-test-docs-editor]';
const CONTENT = `${EDITOR} [contenteditable]`;

/** The fake collab service once the doc page has opened its connection */
async function openCollab(owner) {
  let collab = owner.lookup('service:doc-collab');
  await waitUntil(() => collab.current);
  return collab;
}

export const given = function () {
  return [
    {
      'No collab server is configured': (assert) =>
        async function () {
          this.owner.lookup('service:doc-collab').configured = false;
          assert.ok(true, 'no collab server');
        },
    },
    {
      'The collab server syncs the content "$html" in schema version $version':
        (assert) =>
          async function (html, version) {
            let collab = await openCollab(this.owner);
            collab.simulateSync(html, { schemaVersion: Number(version) });
            await settled();
            assert.true(collab.synced, 'the doc is synced');
          },
    },
    {
      'The collab server syncs the content "$html"': (assert) =>
        async function (html) {
          let collab = await openCollab(this.owner);
          collab.simulateSync(html);
          await settled();
          assert.true(collab.synced, 'the doc is synced');
        },
    },
    {
      'The collab server closes the connection with $code': (assert) =>
        async function (code) {
          let collab = await openCollab(this.owner);
          collab.simulateClose(Number(code));
          await settled();
          assert.strictEqual(
            collab.status,
            'closed',
            'the connection is closed',
          );
        },
    },
    {
      'User types "$text" at the end of the editor': (assert) =>
        async function (text) {
          await waitFor(CONTENT);
          // Tiptap keeps the editor on its view's element; test helpers cannot type into contenteditable
          find(CONTENT).editor.chain().focus('end').insertContent(text).run();
          await settled();
          assert.ok(true, `User types "${text}"`);
        },
    },
    {
      'The paper shows the read-only body': (assert) =>
        async function () {
          assert
            .dom('[data-test-docs-body]')
            .exists('the read-only body shows');
          assert.dom(EDITOR).doesNotExist('no editor');
        },
    },
    {
      'The paper shows the editor, editable': (assert) =>
        async function () {
          await waitFor(CONTENT);
          assert
            .dom('[data-test-docs-body]')
            .doesNotExist('the read-only body is replaced');
          assert.dom(CONTENT).hasAttribute('contenteditable', 'true');
        },
    },
    {
      'The paper shows the editor, read-only': (assert) =>
        async function () {
          await waitFor(CONTENT);
          assert
            .dom('[data-test-docs-body]')
            .doesNotExist('the read-only body is replaced');
          assert.dom(CONTENT).hasAttribute('contenteditable', 'false');
        },
    },
    {
      'The doc content on the collab connection is "$text"': (assert) =>
        async function (text) {
          let collab = this.owner.lookup('service:doc-collab');
          assert.strictEqual(renderContent(collab.ydoc).plainText.trim(), text);
        },
    },
  ];
};

export default function (assert) {
  return steps(assert);
}
