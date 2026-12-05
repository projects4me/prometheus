import { click, fillIn, find, settled, waitFor, waitUntil } from '@ember/test-helpers';
import { renderContent } from 'deltos';
import steps from '../steps';
import { SUGGESTIONS_HTML } from '../../../helpers/doc-suggestions';

const EDITOR = '[data-test-docs-editor]';
const CONTENT = `${EDITOR} [contenteditable]`;

/** The fake collab service once the doc page has opened its connection */
async function openCollab(owner) {
  let collab = owner.lookup('service:doc-collab');
  await waitUntil(() => collab.current);
  return collab;
}

/** The inline suggestion (ins or del) in the editor whose text includes the text */
async function suggestionMark(text) {
  await waitFor(`${CONTENT} [data-suggestion-id]`);
  let marks = [...find(CONTENT).querySelectorAll('ins[data-suggestion-id], del[data-suggestion-id]')];
  return marks.find((mark) => mark.textContent.includes(text));
}

/** The proposed block in the editor whose content includes the text */
async function proposedBlock(text) {
  await waitFor(`${CONTENT} [data-test-suggestion-block]`);
  let blocks = [...find(CONTENT).querySelectorAll('[data-test-suggestion-block]')];
  return blocks.find((block) =>
    block.querySelector('.docs-suggestion-block__content')?.textContent.includes(text),
  );
}

/** The computed colour of a token, read from a probe element on the page */
function tokenColour(token) {
  let probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  let colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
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
      'The collab server syncs Clio suggestions': (assert) =>
        async function () {
          let collab = await openCollab(this.owner);
          collab.simulateSync(SUGGESTIONS_HTML);
          await settled();
          assert.true(collab.synced, 'the doc is synced');
        },
    },
    {
      'The editor shows the suggestion marks and "$count" proposed blocks, one of them streaming':
        (assert) =>
        async function (count) {
          let block = `${CONTENT} [data-test-suggestion-block]`;
          await waitFor(block);
          assert.dom(`${CONTENT} ins[data-suggestion-id]`).exists({ count: 1 });
          assert.dom(`${CONTENT} del[data-suggestion-id]`).exists({ count: 1 });
          assert.dom(block).exists({ count: Number(count) });
          assert.dom(`${block}[data-streaming]`).exists({ count: 1 });
          assert.dom(`${block}[data-op="delete"]`).exists({ count: 2 });
        },
    },
    {
      'The read-only body shows the suggestion marks and "$count" proposed blocks':
        (assert) =>
        async function (count) {
          let body = '[data-test-docs-body]';
          await waitFor(body);
          assert.dom(`${body} ins[data-suggestion-id]`).exists({ count: 1 });
          assert.dom(`${body} del[data-suggestion-id]`).exists({ count: 1 });
          assert
            .dom(`${body} section[data-proposed-block]`)
            .exists({ count: Number(count) });
          assert
            .dom(`${body} section[data-proposed-block][data-op="delete"]`)
            .exists({ count: 2 });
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
      'User selects all the text of the editor': (assert) =>
        async function () {
          await waitFor(CONTENT);
          find(CONTENT).editor.chain().focus().selectAll().run();
          await settled();
          assert.ok(true, 'the text is selected');
        },
    },
    {
      'User clicks the "$name" format button': (assert) =>
        async function (name) {
          await click(`[data-test-docs-format="${name}"]`);
          assert.ok(true, `User clicks ${name}`);
        },
    },
    {
      'User sets the link "$url"': (assert) =>
        async function (url) {
          await fillIn('[data-field="docs-link-url"] input', url);
          await click('[data-test-docs-link-modal] [data-btn="save"]');
          assert.ok(true, `User sets the link ${url}`);
        },
    },
    {
      'User removes the link': (assert) =>
        async function () {
          await click('[data-test-docs-link-modal] [data-btn="left"]');
          assert.ok(true, 'User removes the link');
        },
    },
    {
      'The editor shows "$text" as "$tag"': (assert) =>
        async function (text, tag) {
          assert.dom(`${CONTENT} ${tag}`).hasText(text);
        },
    },
    {
      'The editor has no "$tag"': (assert) =>
        async function (tag) {
          assert.dom(`${CONTENT} ${tag}`).doesNotExist();
        },
    },
    {
      'The editor has $count table rows': (assert) =>
        async function (count) {
          assert.dom(`${CONTENT} table tr`).exists({ count: Number(count) });
        },
    },
    {
      'The editor has no format buttons': (assert) =>
        async function () {
          assert.dom('[data-test-docs-editor-toolbar]').doesNotExist();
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
      'The collab server reports $count unsynced changes': (assert) =>
        async function (count) {
          let collab = await openCollab(this.owner);
          collab.simulateUnsynced(Number(count));
          await settled();
          assert.ok(true, `${count} unsynced changes`);
        },
    },
    {
      'The collab server sends $json': (assert) =>
        async function (json) {
          let collab = await openCollab(this.owner);
          collab.deliver(JSON.parse(json));
          await settled();
          assert.ok(true, `the server sent ${json}`);
        },
    },
    {
      'The collab connection goes $status': (assert) =>
        async function (status) {
          let collab = await openCollab(this.owner);
          collab.simulateStatus(status);
          await settled();
          assert.ok(true, `the connection is ${status}`);
        },
    },
    {
      'The save status is "$state"': (assert) =>
        async function (state) {
          assert.dom(`[data-test-docs-save-status="${state}"]`).exists();
        },
    },
    {
      'The save status reads "$text"': (assert) =>
        async function (text) {
          assert.dom('[data-test-docs-save-status]').includesText(text);
        },
    },
    {
      'No save status shows': (assert) =>
        async function () {
          assert.dom('[data-test-docs-save-status]').doesNotExist();
        },
    },
    {
      'A banner says "$text"': (assert) =>
        async function (text) {
          assert.dom('[data-test-banner-text]').includesText(text);
        },
    },
    {
      'No banner shows': (assert) =>
        async function () {
          assert.dom('[data-test-banner]').doesNotExist();
        },
    },
    {
      'Closing the tab warns': (assert) =>
        async function () {
          let event = new Event('beforeunload', { cancelable: true });
          window.dispatchEvent(event);
          assert.true(event.defaultPrevented, 'the browser is asked to warn');
        },
    },
    {
      'Closing the tab does not warn': (assert) =>
        async function () {
          let event = new Event('beforeunload', { cancelable: true });
          window.dispatchEvent(event);
          assert.false(event.defaultPrevented, 'no warning');
        },
    },
    {
      'The editor is a fresh Y.Doc with the content "$text"': (assert) =>
        async function (text) {
          await waitFor(CONTENT);
          let collab = this.owner.lookup('service:doc-collab');
          assert.strictEqual(renderContent(collab.ydoc).plainText.trim(), text);
          assert.strictEqual(collab.connections.length, 2, 'the connection was opened again');
        },
    },
    {
      'The doc content on the collab connection is "$text"': (assert) =>
        async function (text) {
          let collab = this.owner.lookup('service:doc-collab');
          assert.strictEqual(renderContent(collab.ydoc).plainText.trim(), text);
        },
    },
    {
      'User clicks the suggested text "$text"': (assert) =>
        async function (text) {
          let mark = await suggestionMark(text);
          await click(mark);
          await waitFor('[data-test-suggestion-popover]');
          assert.dom('[data-test-suggestion-popover]').exists();
        },
    },
    {
      'User chooses "$action" in the suggestion popover': (assert) =>
        async function (action) {
          await click(`[data-test-suggestion-popover-action="${action}"]`);
          assert.ok(true, `User chooses ${action}`);
        },
    },
    {
      'User chooses "$action" on the proposed block with "$text"': (assert) =>
        async function (action, text) {
          let block = await proposedBlock(text);
          await click(block.querySelector(`[data-test-suggestion-action="${action}"]`));
          assert.ok(true, `User chooses ${action}`);
        },
    },
    {
      'The proposed block with "$text" offers only "$action"': (assert) =>
        async function (text, action) {
          let block = await proposedBlock(text);
          let actions = [...block.querySelectorAll('[data-test-suggestion-action]')].map(
            (button) => button.getAttribute('data-test-suggestion-action'),
          );
          assert.deepEqual(actions, [action]);
        },
    },
    {
      'User types "$text" into the suggested "$word"': (assert) =>
        async function (text, word) {
          await waitFor(CONTENT);
          let editor = find(CONTENT).editor;
          let pos = -1;
          editor.state.doc.descendants((node, at) => {
            if (pos === -1 && node.isText && node.text.includes(word)) {
              pos = at + node.text.indexOf(word) + 1;
            }
          });
          editor.chain().focus().insertContentAt(pos, text).run();
          await settled();
          assert.notStrictEqual(pos, -1, `"${word}" is in the editor`);
        },
    },
    {
      'User rejects with the reason "$reason"': (assert) =>
        async function (reason) {
          await waitFor('[data-test-docs-reject-modal]');
          await fillIn('[data-field="docs-reject-reason"] textarea', reason);
          await click('[data-test-docs-reject-modal] [data-btn="save"]');
          assert.ok(true, 'rejected with a reason');
        },
    },
    {
      'User rejects without a reason': (assert) =>
        async function () {
          await waitFor('[data-test-docs-reject-modal]');
          await click('[data-test-docs-reject-modal] [data-btn="save"]');
          assert.ok(true, 'rejected without a reason');
        },
    },
    {
      'The collab server received the rejection reason "$reason"': (assert) =>
        async function (reason) {
          let collab = await openCollab(this.owner);
          let sent = collab.sent.filter((message) => message.type === 'decision.reason');
          assert.strictEqual(sent.length, 1, 'one decision.reason was sent');
          assert.strictEqual(sent[0].reason, reason, 'with the reason');
          assert.ok(sent[0].suggestionId, 'for a suggestion');
        },
    },
    {
      'The collab server received no rejection reason': (assert) =>
        async function () {
          let collab = await openCollab(this.owner);
          let sent = collab.sent.filter((message) => message.type === 'decision.reason');
          assert.strictEqual(sent.length, 0, 'no decision.reason was sent');
        },
    },
    {
      'The editor shows "$text" with no suggestion on it': (assert) =>
        async function (text) {
          await settled();
          assert.dom(CONTENT).includesText(text);
          let marked = [...find(CONTENT).querySelectorAll('ins, del, [data-test-suggestion-block]')];
          assert.false(
            marked.some((element) => element.textContent.includes(text)),
            `"${text}" is no longer a suggestion`,
          );
        },
    },
    {
      'The editor no longer shows "$text"': (assert) =>
        async function (text) {
          await settled();
          assert.dom(CONTENT).doesNotIncludeText(text);
        },
    },
    {
      'The proposed blocks offer no actions': (assert) =>
        async function () {
          await waitFor(`${CONTENT} [data-test-suggestion-block]`);
          assert.dom(`${CONTENT} [data-test-suggestion-actions]`).isNotVisible();
        },
    },
    {
      'The proposed block with "$text" has the "$op" suggestion frame': (assert) =>
        async function (text, op) {
          let block = await proposedBlock(text);
          let style = getComputedStyle(block);
          let [bg, edge] =
            op === 'insert'
              ? ['--p4m-color-success-bg', '--p4m-color-success']
              : ['--p4m-color-danger-bg', '--p4m-color-danger'];
          assert.strictEqual(block.getAttribute('data-op'), op);
          assert.strictEqual(style.backgroundColor, tokenColour(bg), 'tinted');
          assert.strictEqual(style.borderLeftColor, tokenColour(edge), 'edged');
          assert.strictEqual(style.borderTopColor, tokenColour(edge), 'framed');
          assert.true(
            parseFloat(style.borderLeftWidth) > parseFloat(style.borderTopWidth),
            'the left edge is thicker than the frame',
          );
          assert.notStrictEqual(style.backgroundColor, 'rgba(0, 0, 0, 0)', 'the block is not transparent like doc text');
          let reason = block.querySelector('[data-test-suggestion-reason]');
          assert.false(
            getComputedStyle(reason).textDecorationLine.includes('line-through'),
            'the reason is not struck through',
          );
          let actions = block.querySelector('[data-test-suggestion-actions]');
          assert.strictEqual(getComputedStyle(actions).position, 'sticky', 'the actions stay in view');
        },
    },
    {
      'Clicking the suggested text "$text" opens no popover': (assert) =>
        async function (text) {
          let mark = await suggestionMark(text);
          await click(mark);
          assert.dom('[data-test-suggestion-popover]').doesNotExist();
        },
    },
  ];
};

export default function (assert) {
  return steps(assert);
}
