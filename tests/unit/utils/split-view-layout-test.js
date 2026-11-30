/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import {
    clamp,
    dragWidth,
    keyWidth,
    mainMinWidth,
    normalizeLayout,
    overflowingPanes,
    sideLimits,
    sideWidth
} from 'prometheus/utils/split-view-layout';

const WIDE = 1440;
const NARROW = 1000;

module('Unit | Utility | split-view-layout', function () {
    test('normalizeLayout drops malformed values', function (assert) {
        assert.deepEqual(normalizeLayout(null), { widths: {}, collapsed: [], expanded: null });
        assert.deepEqual(normalizeLayout('x'), { widths: {}, collapsed: [], expanded: null });
        assert.deepEqual(
            normalizeLayout({ widths: { list: 310.4, bad: 'x', neg: -3, inf: Infinity }, collapsed: ['a', 1, 'a'], expanded: 4 }),
            { widths: { list: 310 }, collapsed: ['a'], expanded: null }
        );
        assert.strictEqual(normalizeLayout({ expanded: 'main' }).expanded, 'main');
    });

    test('side panes default to 300 / 220 / 480 and cap at 300px in a narrow window', function (assert) {
        assert.deepEqual(sideLimits({}, WIDE), { min: 220, max: 480 });
        assert.deepEqual(sideLimits({}, NARROW), { min: 220, max: 300 });
        assert.deepEqual(sideLimits({ minWidth: 320, maxWidth: 600 }, NARROW), { min: 320, max: 320 }, 'never below the minimum');
        assert.strictEqual(sideWidth({ key: 'list' }, normalizeLayout(null), WIDE), 300);
        assert.strictEqual(sideWidth({ key: 'list' }, normalizeLayout({ widths: { list: 900 } }), WIDE), 480);
        assert.strictEqual(sideWidth({ key: 'list' }, normalizeLayout({ widths: { list: 400 } }), NARROW), 300);
        assert.strictEqual(sideWidth({ key: 'list', width: 100 }, normalizeLayout(null), WIDE), 220);
    });

    test('the main pane keeps 360px, and 480px in a narrow window', function (assert) {
        assert.strictEqual(mainMinWidth({}, WIDE), 360);
        assert.strictEqual(mainMinWidth({}, NARROW), 480);
        assert.strictEqual(mainMinWidth({ minWidth: 600 }, NARROW), 600);
    });

    test('keyWidth: arrows by 16px towards the main pane, Home and End to the limits', function (assert) {
        let limits = { min: 220, max: 480 };
        assert.strictEqual(keyWidth('ArrowRight', 300, 'left', limits), 316);
        assert.strictEqual(keyWidth('ArrowLeft', 300, 'left', limits), 284);
        assert.strictEqual(keyWidth('ArrowLeft', 300, 'right', limits), 316);
        assert.strictEqual(keyWidth('ArrowRight', 300, 'right', limits), 284);
        assert.strictEqual(keyWidth('Home', 300, 'left', limits), 220);
        assert.strictEqual(keyWidth('End', 300, 'left', limits), 480);
        assert.strictEqual(keyWidth('a', 300, 'left', limits), null);
    });

    test('dragWidth follows the pointer on either side, clamp holds the limits', function (assert) {
        assert.strictEqual(dragWidth(300, 40, 'left'), 340);
        assert.strictEqual(dragWidth(300, 40, 'right'), 260);
        assert.strictEqual(clamp(500, 220, 480), 480);
        assert.strictEqual(clamp(100, 220, 480), 220);
    });

    test('overflowingPanes collapses the rightmost open side panes until the main pane fits', function (assert) {
        let panes = [
            { key: 'tree', side: true },
            { key: 'doc', side: false },
            { key: 'comments', side: true }
        ];
        let layout = normalizeLayout(null);
        // 300 + 8 + 360 + 300 + 8 = 976
        assert.deepEqual(overflowingPanes(panes, layout, 1000, WIDE), []);
        assert.deepEqual(overflowingPanes(panes, layout, 900, WIDE), ['comments']);
        assert.deepEqual(overflowingPanes(panes, layout, 500, WIDE), ['comments', 'tree']);
        assert.deepEqual(overflowingPanes(panes, normalizeLayout({ collapsed: ['comments'] }), 760, WIDE), [], 'a collapsed pane is a strip already');
        assert.deepEqual(overflowingPanes(panes, normalizeLayout({ expanded: 'doc' }), 300, WIDE), [], 'nothing while a pane is expanded');
        assert.deepEqual(overflowingPanes(panes, layout, 0, WIDE), [], 'nothing before the width is known');
    });
});
