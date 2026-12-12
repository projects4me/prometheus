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

  test('keeps the diagram type and language on a pre', function (assert) {
    let pre = parse(
      sanitizeHtml('<pre data-type="diagram" data-language="mermaid" onclick="x()" style="x">graph TD</pre>'),
    ).querySelector('pre');
    assert.strictEqual(pre.getAttribute('data-type'), 'diagram');
    assert.strictEqual(pre.getAttribute('data-language'), 'mermaid');
    assert.strictEqual(pre.textContent, 'graph TD');
    assert.notOk(pre.hasAttribute('onclick'));
    assert.notOk(pre.hasAttribute('style'));
  });

  test('drops other diagram values and the attributes on other tags', function (assert) {
    let doc = parse(
      sanitizeHtml(
        '<pre data-type="other" data-language="mermaid">a</pre><pre data-type="diagram" data-language="dot">b</pre><pre data-language="mermaid">c</pre><div data-type="diagram" data-language="mermaid">d</div>',
      ),
    );
    let [first, second, third] = doc.querySelectorAll('pre');
    assert.notOk(first.hasAttribute('data-type'));
    assert.notOk(first.hasAttribute('data-language'));
    assert.strictEqual(second.getAttribute('data-type'), 'diagram');
    assert.notOk(second.hasAttribute('data-language'));
    assert.notOk(third.hasAttribute('data-language'));
    assert.notOk(doc.querySelector('div').hasAttribute('data-type'));
    assert.notOk(doc.querySelector('div').hasAttribute('data-language'));
  });
});
