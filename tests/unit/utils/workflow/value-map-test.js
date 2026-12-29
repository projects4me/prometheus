/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import evaluate from 'prometheus/utils/transform/evaluate';
import { buildValueMap, duplicateFrom, isCustomExpression, readValueMap, treeError } from 'prometheus/utils/workflow/value-map';

module('Unit | Utility | workflow/value-map', function () {
    const map = {
        source: 'issue.typeId',
        rows: [{ from: '11', to: 'Fehler' }, { from: '12', to: 'Aufgabe' }],
        fallback: 'Sonst'
    };

    test('buildValueMap writes the valueMap tree with the table as a multi-key object', function (assert) {
        assert.deepEqual(buildValueMap(map), {
            expr: { valueMap: [{ field: 'issue.typeId' }, { 11: 'Fehler', 12: 'Aufgabe' }, 'Sonst'] }
        });
    });

    test('a table of fewer than two rows is written as an object node, an empty default is left out', function (assert) {
        assert.deepEqual(buildValueMap({ source: 'a', rows: [{ from: 'x', to: 'y' }] }), {
            expr: { valueMap: [{ field: 'a' }, { object: { x: 'y' } }] }
        });
        assert.deepEqual(buildValueMap({ source: 'a', rows: [{ from: '', to: 'y' }] }).expr.valueMap[1], { object: {} });
    });

    test('no source gives no tree', function (assert) {
        assert.strictEqual(buildValueMap({ rows: map.rows }), '');
    });

    test('readValueMap reads back what buildValueMap wrote, one row or none included', function (assert) {
        assert.deepEqual(readValueMap(buildValueMap(map)), map);
        let one = { source: 'a', rows: [{ from: 'x', to: 'y' }], fallback: '' };
        assert.deepEqual(readValueMap(buildValueMap(one)), one);
        let none = { source: 'a', rows: [], fallback: '' };
        assert.deepEqual(readValueMap(buildValueMap(none)), none);
    });

    test('a hand-written tree is not read back and counts as custom', function (assert) {
        let custom = { expr: { upper: [{ field: 'issue.subject' }] } };
        assert.strictEqual(readValueMap(custom), null);
        assert.true(isCustomExpression(custom));
        let nested = { expr: { valueMap: [{ field: 'a' }, { x: { field: 'b' }, y: 'z' }] } };
        assert.strictEqual(readValueMap(nested), null);
        assert.false(isCustomExpression(buildValueMap(map)));
        assert.false(isCustomExpression('{issue.id}'));
    });

    test('the built tree passes the validator and evaluates to the mapped value', function (assert) {
        let tree = buildValueMap(map).expr;
        assert.strictEqual(treeError({ expr: tree }), null);
        let run = typeId => evaluate(tree, { issue: { typeId } }, 1);
        assert.strictEqual(run('11'), 'Fehler');
        assert.strictEqual(run('12'), 'Aufgabe');
        assert.strictEqual(run('99'), 'Sonst');
    });

    test('duplicateFrom names the first value used twice', function (assert) {
        assert.strictEqual(duplicateFrom([{ from: 'a' }, { from: 'b' }, { from: 'a' }]), 'a');
        assert.strictEqual(duplicateFrom([{ from: '' }, { from: '' }]), null);
    });
});
