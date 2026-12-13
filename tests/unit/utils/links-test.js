import { module, test } from 'qunit';
import {
  parseHref,
  isWebUrl,
  isExternalUrl,
  isInternalUrl,
} from 'prometheus/utils/links';

module('Unit | Utility | links', function () {
  test('parseHref resolves a relative href against the page and returns null for a non-URL', function (assert) {
    assert.strictEqual(
      parseHref('/app/project/aprom').origin,
      window.location.origin,
    );
    assert.strictEqual(parseHref('http://['), null);
  });

  test('only http(s) URLs are web URLs', function (assert) {
    assert.true(isWebUrl(parseHref('https://example.com')));
    assert.false(isWebUrl(parseHref('mailto:team@example.com')));
    assert.false(isWebUrl(parseHref('javascript:void(0)')));
    assert.false(isWebUrl(null));
  });

  test('external and internal follow the origin, and non-web URLs are neither', function (assert) {
    assert.true(isExternalUrl(parseHref('https://github.com/projects4me')));
    assert.false(isInternalUrl(parseHref('https://github.com/projects4me')));
    assert.true(isInternalUrl(parseHref('/app/project/aprom/docs/12')));
    assert.false(isExternalUrl(parseHref('/app/project/aprom/docs/12')));
    let mail = parseHref('mailto:team@example.com');
    assert.false(isExternalUrl(mail));
    assert.false(isInternalUrl(mail));
  });
});
