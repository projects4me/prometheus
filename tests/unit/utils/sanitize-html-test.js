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

  test('keeps a table with a header row and body rows', function (assert) {
    let doc = parse(
      sanitizeHtml(
        '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>',
      ),
    );
    assert.strictEqual(doc.querySelectorAll('table > thead > tr > th').length, 2);
    assert.strictEqual(doc.querySelectorAll('table > tbody > tr > td').length, 2);
  });

  test('keeps colgroup and col', function (assert) {
    let doc = parse(
      sanitizeHtml('<table><colgroup><col></colgroup><tbody><tr><td>1</td></tr></tbody></table>'),
    );
    assert.ok(doc.querySelector('table > colgroup > col'));
  });

  test('keeps colspan and rowspan as positive integers only', function (assert) {
    let doc = parse(
      sanitizeHtml(
        '<table><tbody><tr><td colspan="2" rowspan="3">a</td><td colspan="x" rowspan="-1">b</td><th colspan="0">c</th><td colspan="2abc">d</td><td colspan="999999999">e</td></tr></tbody></table>',
      ),
    );
    let cells = doc.querySelectorAll('td, th');
    assert.strictEqual(cells[0].getAttribute('colspan'), '2');
    assert.strictEqual(cells[0].getAttribute('rowspan'), '3');
    assert.false(cells[1].hasAttribute('colspan'));
    assert.false(cells[1].hasAttribute('rowspan'));
    assert.false(cells[2].hasAttribute('colspan'));
    assert.false(cells[3].hasAttribute('colspan'));
    assert.false(cells[4].hasAttribute('colspan'));
  });

  test('removes other attributes from table tags', function (assert) {
    let doc = parse(
      sanitizeHtml(
        '<table style="x:y" onclick="a()" data-block-id="b"><tbody><tr onclick="a()"><td colwidth="100" style="x:y" data-block-id="b" colspan="2">a</td></tr></tbody></table>',
      ),
    );
    assert.strictEqual(doc.querySelector('table').attributes.length, 0);
    assert.strictEqual(doc.querySelector('tr').attributes.length, 0);
    assert.deepEqual(
      [...doc.querySelector('td').attributes].map((a) => a.name),
      ['colspan'],
    );
  });
});
