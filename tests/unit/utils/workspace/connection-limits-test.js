import { module, test } from 'qunit';
import { buildLimits, limitEntries, limitErrors } from 'prometheus/utils/workspace/connection-limits';

module('Unit | Utility | workspace/connection-limits', function () {
    test('limitEntries reads scalar and detailed entries with the overrides', function (assert) {
        let rows = limitEntries({
            effectiveLimits: { a: 5, b: { value: 7, source: 'system', unit: 'count', default: 7, maximum: 9 } },
            limits: { a: 5 }
        });
        assert.deepEqual(rows.map((row) => [row.name, row.effective, row.override]), [['a', 5, '5'], ['b', 7, '']]);
        assert.strictEqual(rows[1].source, 'system');
        assert.deepEqual(limitEntries({}), []);
    });

    test('buildLimits drops empty drafts and flags non numbers', function (assert) {
        assert.deepEqual(buildLimits({ a: '5', b: '', c: ' ' }), { limits: { a: 5 }, errors: {} });
        assert.deepEqual(buildLimits({ a: '1.5' }).errors, { a: true });
    });

    test('limitErrors puts a message on the limit it names', function (assert) {
        let error = { errors: [{ detail: 'limits.retries.max must be at most 10.' }, { detail: 'Something else' }] };
        let result = limitErrors(error, ['limits.retries.max']);
        assert.deepEqual(result.fields, { 'limits.retries.max': 'limits.retries.max must be at most 10.' });
        assert.deepEqual(result.general, ['Something else']);
        assert.false(result.forbidden);
    });
});
