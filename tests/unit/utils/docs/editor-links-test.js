import { module, test } from 'qunit';
import { generateHTML } from '@tiptap/html';
import { editorExtensions } from 'deltos';
import { withAppLinks } from 'prometheus/utils/docs/editor-links';

/** One paragraph with a link to href */
function linkDoc(href, attrs = {}) {
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'link',
            marks: [{ type: 'link', attrs: { href, ...attrs } }],
          },
        ],
      },
    ],
  };
}

/** The anchor generateHTML draws for the doc */
function anchor(doc) {
  let holder = document.createElement('div');
  holder.innerHTML = generateHTML(doc, withAppLinks(editorExtensions()));
  return holder.querySelector('a');
}

module('Unit | Utility | docs/editor-links', function () {
  test('an internal link is drawn without a new-tab target, even when one is stored', function (assert) {
    let link = anchor(
      linkDoc('/app/project/aprom/docs/12', {
        target: '_blank',
        rel: 'noopener noreferrer nofollow',
      }),
    );
    assert.strictEqual(link.getAttribute('href'), '/app/project/aprom/docs/12');
    assert.strictEqual(link.getAttribute('target'), null);
    assert.strictEqual(link.getAttribute('rel'), null);
  });

  test('an external link opens in a new tab', function (assert) {
    let link = anchor(linkDoc('https://github.com/projects4me'));
    assert.strictEqual(link.getAttribute('target'), '_blank');
    assert.strictEqual(link.getAttribute('rel'), 'noopener noreferrer');
  });

  test('a mailto: link is not given a new-tab target', function (assert) {
    let link = anchor(linkDoc('mailto:team@example.com'));
    assert.strictEqual(link.getAttribute('target'), null);
    assert.strictEqual(link.getAttribute('rel'), null);
  });

  test('the other extensions are kept as they are', function (assert) {
    let extensions = editorExtensions();
    let mapped = withAppLinks(extensions);
    assert.strictEqual(mapped.length, extensions.length);
    assert.ok(
      mapped.every((extension, index) =>
        extension.name !== 'link'
          ? extension === extensions[index]
          : extension !== extensions[index],
      ),
    );
  });
});
