import { module, test } from 'qunit';
import plainText from 'prometheus/helpers/plain-text';

module('Unit | Helper | plain-text', function () {
    const run = html => plainText.compute ? plainText.compute([html]) : plainText([html]);

    test('it returns an empty string for null and undefined', function (assert) {
        assert.strictEqual(run(null), '');
        assert.strictEqual(run(undefined), '');
    });

    test('it removes tags, including nested ones, and decodes entities', function (assert) {
        assert.strictEqual(run('<p>Fish &amp; <b>chips <i>now</i></b></p>'), 'Fish & chips now');
    });

    test('it drops script and style content', function (assert) {
        assert.strictEqual(run('a<script>alert(1)</script><style>p{}</style>b'), 'ab');
    });

    test('it collapses whitespace', function (assert) {
        assert.strictEqual(run('<p>a\n\n  b</p>\n<p> c </p>'), 'a b c');
    });
});
