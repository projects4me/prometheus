import { module, test } from 'qunit';
import { isPending, readBaseline } from 'prometheus/utils/capacity/calibration';

module('Unit | Utility | capacity/calibration', function () {
    test('isPending is true for queued and running only', function (assert) {
        assert.true(isPending('queued'));
        assert.true(isPending('running'));
        assert.false(isPending('done'));
        assert.false(isPending('skipped'));
    });

    test('readBaseline reads lanes and the database write rate', function (assert) {
        let baseline = readBaseline(JSON.stringify({
            lanes: { default: { workers: 2, workerSecondsPerHour: 7200, jobOverheadMs: { p50: 12, p95: 30 } } },
            dbWritesPerHour: 500,
            measuredAt: 'now'
        }));

        assert.deepEqual(baseline.lanes, [{ lane: 'default', workers: 2, workerSecondsPerHour: 7200, overheadP50: 12, overheadP95: 30 }]);
        assert.strictEqual(baseline.dbWritesPerHour, 500);
    });

    test('readBaseline tolerates missing overhead and unreadable results', function (assert) {
        assert.strictEqual(readBaseline({ lanes: { a: { workers: 1 } } }).lanes[0].overheadP50, null);
        assert.deepEqual(readBaseline('not json').lanes, []);
        assert.deepEqual(readBaseline(null).lanes, []);
    });
});
