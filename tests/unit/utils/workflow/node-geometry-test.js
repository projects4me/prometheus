/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { edgePath, nodeHeight } from 'prometheus/utils/workflow/node-geometry';

module('Unit | Utility | workflow/node-geometry', function() {
    test('edgePath goes left to right with a mid-point turn', function(assert) {
        assert.strictEqual(edgePath({ x: 0, y: 0 }, { x: 200, y: 100 }), 'M 0 0 H 100 V 100 H 200');
    });

    test('edgePath routes around the nodes when the target is behind the source', function(assert) {
        assert.strictEqual(edgePath({ x: 300, y: 0 }, { x: 100, y: 100 }), 'M 300 0 H 320 V 50 H 80 V 100 H 100');
    });

    test('edgePath handles a target straight below', function(assert) {
        assert.strictEqual(edgePath({ x: 200, y: 0 }, { x: 200, y: 100 }), 'M 200 0 H 220 V 50 H 180 V 100 H 200');
    });

    test('edgePath drops below the nodes when source and target are in the same row', function(assert) {
        let midY = nodeHeight(1) / 2 + 20;
        assert.strictEqual(edgePath({ x: 300, y: 0 }, { x: 100, y: 0 }), `M 300 0 H 320 V ${midY} H 80 V 0 H 100`);
        assert.strictEqual(edgePath({ x: 300, y: 0 }, { x: 100, y: 0.5 }), `M 300 0 H 320 V ${0.5 + midY} H 80 V 0.5 H 100`);
    });

    test('edgePath is forward from a distance of 40 and wraps around below it', function(assert) {
        assert.strictEqual(edgePath({ x: 0, y: 0 }, { x: 40, y: 100 }), 'M 0 0 H 20 V 100 H 40');
        assert.strictEqual(edgePath({ x: 0, y: 0 }, { x: 39, y: 100 }), 'M 0 0 H 20 V 50 H 19 V 100 H 39');
    });

    test('edgePath only uses horizontal and vertical segments', function(assert) {
        [[{ x: 0, y: 0 }, { x: 300, y: 5 }], [{ x: 300, y: 0 }, { x: 0, y: 0 }]].forEach(([from, to]) => {
            assert.ok(/^M [\d.-]+ [\d.-]+( [HV] [\d.-]+)+$/.test(edgePath(from, to)), edgePath(from, to));
        });
    });
});
