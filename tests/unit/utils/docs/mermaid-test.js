import { module, test } from 'qunit';
import DOMPurify from 'dompurify';
import { renderMermaid, sanitizeSvg } from 'prometheus/utils/docs/mermaid';

module('Unit | Utility | docs/mermaid', function () {
  test('sanitizeSvg drops scripts, event handlers and javascript: links', function (assert) {
    let clean = sanitizeSvg(
      DOMPurify,
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><g onload="alert(2)"><a href="javascript:alert(3)"><text onclick="alert(4)">Hi</text></a></g></svg>',
    );

    assert.notOk(/<script/i.test(clean), 'no script element');
    assert.notOk(/onload|onclick/i.test(clean), 'no event handlers');
    assert.notOk(/javascript:/i.test(clean), 'no javascript: link');
    assert.ok(clean.includes('<text>Hi</text>'), 'the drawing stays');
  });

  test('renders Mermaid source to SVG', async function (assert) {
    let svg = await renderMermaid('graph TD\n  Alpha --> Beta');

    assert.ok(svg.startsWith('<svg'), 'an SVG');
    assert.ok(svg.includes('Alpha'), 'with the first node label');
    assert.ok(svg.includes('Beta'), 'with the second node label');
  });

  test('rejects source that does not parse', async function (assert) {
    await assert.rejects(renderMermaid('graph TD\n  Alpha -->'));
  });

  test('no script from the diagram source survives', async function (assert) {
    let svg = await renderMermaid(
      'graph TD\n  A["<img src=x onerror=alert(1)>"] --> B["<script>alert(2)</script>"]\n  click A "javascript:alert(3)"',
    );

    assert.notOk(/<script/i.test(svg), 'no script element');
    assert.notOk(/onerror|onclick/i.test(svg), 'no event handlers');
    assert.notOk(/javascript:/i.test(svg), 'no javascript: link');
  });
});
