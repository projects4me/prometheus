import { module, test } from 'qunit';
import sanitizeHtml from 'prometheus/utils/sanitize-html';
import {
  DELETE_MARK,
  INSERT_BLOCK_HTML,
  INSERT_MARK,
} from 'prometheus/tests/helpers/doc-suggestions';

function parse(html) {
  return new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
}

module('Unit | Utility | sanitize-html', function () {
  test('keeps suggestion marks with their data attributes', function (assert) {
    let doc = parse(sanitizeHtml(`<p>${INSERT_MARK}${DELETE_MARK}</p>`));
    assert.strictEqual(
      doc.querySelector('ins').dataset.suggestionId,
      's_000000000001',
    );
    assert.strictEqual(doc.querySelector('ins').dataset.suggestionAuthorid, '9');
    assert.strictEqual(doc.querySelector('del').dataset.suggestionActedfor, '7');
  });

  test('keeps a proposed block with op, block id and reason', function (assert) {
    let section = parse(sanitizeHtml(INSERT_BLOCK_HTML)).querySelector(
      'section[data-proposed-block]',
    );
    assert.strictEqual(section.dataset.op, 'insert');
    assert.strictEqual(section.dataset.blockId, 'bbbbbbbbbbbb');
    assert.strictEqual(
      section.dataset.suggestionReason,
      'The plan lacks a rollback step.',
    );
    assert.strictEqual(
      section.querySelector('p').textContent,
      'Add a rollback step.',
    );
  });

  test('still drops other attributes, scripts and handlers', function (assert) {
    let html = sanitizeHtml(
      '<section data-proposed-block onclick="x()" style="x" class="y" data-other="1"><p onmouseover="x()">a</p><script>x()</script></section>',
    );
    assert.notOk(
      /onclick|onmouseover|style|class|data-other|script/.test(html),
      html,
    );
    assert.ok(html.includes('data-proposed-block'));
  });
});
