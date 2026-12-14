import { module, test } from 'qunit';
import { buildTimeline, isOpenStatus } from 'prometheus/utils/workflow/run-timeline';

const step = (sequence, tokenId, extra = {}) => ({ sequence, tokenId, kind: 'issue.created', category: 'action', ...extra });

module('Unit | Utility | workflow/run-timeline', function () {
    test('a run with one token is one column', function (assert) {
        let timeline = buildTimeline([step(1, 'a'), step(2, 'a')]);
        assert.strictEqual(timeline.segments.length, 1);
        assert.strictEqual(timeline.segments[0].steps.length, 2);
        assert.deepEqual(timeline.undo, []);
    });

    test('branches become columns ordered by first sequence, the join continues the main column', function (assert) {
        let timeline = buildTimeline([step(1, 'a'), step(2, 'b'), step(3, 'c'), step(4, 'b'), step(5, 'a', { kind: 'join' })]);
        assert.strictEqual(timeline.segments.length, 3);
        let { branches } = timeline.segments[1];
        assert.deepEqual(branches.map(branch => branch.steps.map(s => s.sequence)), [[2, 4], [3]]);
        assert.strictEqual(branches[0].absorbedBy.sequence, 5);
        assert.deepEqual(timeline.segments[2].steps.map(s => s.sequence), [5]);
    });

    test('undo steps come last, newest first', function (assert) {
        let timeline = buildTimeline([step(1, 'a'), step(2, 'a', { category: 'compensation' }), step(3, 'a', { category: 'compensation' })]);
        assert.deepEqual(timeline.undo.map(s => s.sequence), [3, 2]);
        assert.strictEqual(timeline.segments[0].steps.length, 1);
    });

    test('isOpenStatus', function (assert) {
        assert.true(isOpenStatus('compensating'));
        assert.false(isOpenStatus('failed'));
    });
});
