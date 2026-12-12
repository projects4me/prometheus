/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

const diagram = (source) =>
  `<pre data-type="diagram" data-language="mermaid">${source}</pre>`;

module('Integration | Modifier | docs-render-diagrams', function (hooks) {
  setupRenderingTest(hooks);

  test('it draws a diagram', async function (assert) {
    this.set('html', diagram('graph TD\n  Alpha --&gt; Beta'));
    await render(hbs`<div data-test-body {{docs-render-diagrams this.html}}>{{sanitize-html this.html}}</div>`);
    assert.dom('[data-test-docs-diagram-preview] svg').exists();
    assert.dom('[data-test-docs-diagram-preview]').includesText('Alpha');
  });

  test('it shows the error and keeps the source for bad Mermaid', async function (assert) {
    this.set('html', diagram('graph TD\n  Alpha --&gt;'));
    await render(hbs`<div {{docs-render-diagrams this.html}}>{{sanitize-html this.html}}</div>`);
    assert.dom('[data-test-callout="danger"]').exists();
    assert.dom('[data-test-docs-diagram-source]').includesText('Alpha');
    assert.dom('[data-test-docs-diagram]').hasAttribute('data-error');
  });

  test('it leaves a doc without diagrams and an empty diagram alone', async function (assert) {
    this.set('html', '<p>Plain</p>' + diagram('  '));
    await render(hbs`<div {{docs-render-diagrams this.html}}>{{sanitize-html this.html}}</div>`);
    assert.dom('[data-test-docs-diagram-preview]').doesNotExist();
    assert.dom('pre').exists();
  });

  test('it redraws when the html changes', async function (assert) {
    this.set('html', diagram('graph TD\n  Alpha --&gt; Beta'));
    await render(hbs`<div {{docs-render-diagrams this.html}}>{{sanitize-html this.html}}</div>`);
    this.set('html', diagram('graph TD\n  Gamma --&gt; Delta'));
    await settled();
    assert.dom('[data-test-docs-diagram-preview]').includesText('Gamma');
    assert.dom('[data-test-docs-diagram-preview]').doesNotIncludeText('Alpha');
  });

  test('a script or click directive in the source does not reach the DOM', async function (assert) {
    this.set(
      'html',
      diagram(
        'graph TD\n  A[&quot;&lt;img src=x onerror=alert(1)&gt;&quot;] --&gt; B\n  click A &quot;javascript:alert(3)&quot;',
      ),
    );
    await render(hbs`<div data-test-body {{docs-render-diagrams this.html}}>{{sanitize-html this.html}}</div>`);
    let body = this.element.querySelector('[data-test-body]');
    assert.notOk(body.querySelector('script, img'), 'no script or img element');
    assert.notOk(/onerror|javascript:/i.test(body.querySelector('[data-test-docs-diagram-preview]').innerHTML));
  });
});
