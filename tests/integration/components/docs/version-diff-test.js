import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | docs/version-diff', function (hooks) {
    setupRenderingTest(hooks);

    test('shows each block kind with its label', async function (assert) {
        this.set('before', '<p data-block-id="a">Same text</p><p data-block-id="b">Old words here</p><p data-block-id="c">Gone block</p>');
        this.set('after', '<p data-block-id="a">Same text</p><p data-block-id="b">New words here</p><p data-block-id="d">Fresh block</p>');
        await render(hbs`<Docs::VersionDiff @before={{this.before}} @after={{this.after}} />`);
        assert.dom('[data-test-docs-diff-block="same"]').hasText('Same text');
        assert.dom('[data-test-docs-diff-block="same"] [data-test-docs-diff-label]').doesNotExist();
        assert.dom('[data-test-docs-diff-block="added"] [data-test-docs-diff-label]').hasText('Added');
        assert.dom('[data-test-docs-diff-block="added"]').includesText('Fresh block');
        assert.dom('[data-test-docs-diff-block="removed"] [data-test-docs-diff-label]').hasText('Removed');
        assert.dom('[data-test-docs-diff-block="removed"]').includesText('Gone block');
        assert.dom('[data-test-docs-diff-block="changed"] [data-test-docs-diff-label]').hasText('Changed');
        assert.dom('[data-test-docs-diff-block="changed"] ins').includesText('New');
        assert.dom('[data-test-docs-diff-block="changed"] del').includesText('Old');
        assert.dom('[data-test-docs-diff-none]').doesNotExist();
    });

    test('shows No differences for equal content', async function (assert) {
        this.set('html', '<p data-block-id="a">Same</p>');
        await render(hbs`<Docs::VersionDiff @before={{this.html}} @after={{this.html}} />`);
        assert.dom('[data-test-docs-diff-none]').hasText('No differences');
    });

    test('escapes the text of changed blocks and sanitizes the others', async function (assert) {
        this.set('before', '<p data-block-id="a">Plain</p>');
        this.set('after', '<p data-block-id="a">&lt;img src=x onerror=alert(1)&gt; Plain</p><p data-block-id="b">Safe</p><script>window.__diffXss = true;</script>');
        await render(hbs`<Docs::VersionDiff @before={{this.before}} @after={{this.after}} />`);
        assert.dom('[data-test-docs-diff-text] img').doesNotExist('changed text is escaped, not parsed');
        assert.dom('[data-test-docs-diff-text]').includesText('<img src=x onerror=alert(1)>');
        assert.dom('[data-test-docs-diff] script').doesNotExist();
        assert.notOk(window.__diffXss, 'nothing ran');
    });
});
