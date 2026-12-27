import { module, test } from 'qunit';
import {
    buildDeliveriesRequest,
    buildInboxRequest,
    errorVariant,
    excerptOf,
    formatDuration,
    isSuccess
} from 'prometheus/utils/workspace/connection-logs';

module('Unit | Utility | workspace/connection-logs', function () {
    test('the deliveries query follows the outcome filter, newest first', function (assert) {
        assert.strictEqual(buildDeliveriesRequest('4', { outcome: 'all', page: 2 }).query, '(Integrationdelivery.connectionId : 4)');
        assert.strictEqual(buildDeliveriesRequest('4', { outcome: 'ok' }).query, '(Integrationdelivery.connectionId : 4) AND (Integrationdelivery.outcome : ok)');
        assert.strictEqual(buildDeliveriesRequest('4', { outcome: 'failed' }).query, '(Integrationdelivery.connectionId : 4) AND (Integrationdelivery.outcome !: ok)');
        let request = buildDeliveriesRequest('4', { page: 'x' });
        assert.deepEqual([request.order, request.page], ['DESC', 1]);
    });

    test('the inbox query follows the status filter and ignores unknown ones', function (assert) {
        assert.strictEqual(buildInboxRequest('4', { status: 'processed' }).query, '(Integrationinbox.connectionId : 4) AND (Integrationinbox.status : processed)');
        assert.strictEqual(buildInboxRequest('4', { status: 'bogus' }).query, '(Integrationinbox.connectionId : 4)');
    });

    test('outcome helpers', function (assert) {
        assert.true(isSuccess({ outcome: 'ok' }));
        assert.false(isSuccess({ outcome: 'timeout' }));
        assert.strictEqual(errorVariant('timeout'), 'warning');
        assert.strictEqual(errorVariant('auth'), 'danger');
        assert.strictEqual(formatDuration(340), '340 ms');
        assert.strictEqual(formatDuration(2100), '2.1 s');
        assert.strictEqual(formatDuration(null), '');
        assert.strictEqual(excerptOf({ error: 'boom', responseExcerpt: 'x' }), 'boom');
        assert.strictEqual(excerptOf({ responseExcerpt: 'x' }), 'x');
    });
});
