import { module, test } from 'qunit';
import { circuitView, detailFields, firstMessage, statusActions } from 'prometheus/utils/workspace/connection-page';

module('Unit | Utility | workspace/connection-page', function () {
    test('statusActions follows the status table', function (assert) {
        assert.deepEqual(statusActions('active'), ['paused', 'disabled']);
        assert.deepEqual(statusActions('needs_attention'), ['active', 'paused', 'disabled']);
        assert.deepEqual(statusActions('paused'), ['active', 'disabled']);
        assert.deepEqual(statusActions('disabled'), ['active']);
        assert.deepEqual(statusActions('nope'), []);
    });

    test('circuitView reads half-open when the retry time has passed', function (assert) {
        let now = new Date('2026-12-27T10:00:00Z');
        assert.strictEqual(circuitView({ circuitState: 'closed' }, now), 'closed');
        assert.strictEqual(circuitView({ circuitState: 'open', circuitRetryAt: '2026-12-27 11:00:00' }, now), 'open');
        assert.strictEqual(circuitView({ circuitState: 'open', circuitRetryAt: '2026-12-27 09:00:00' }, now), 'half-open');
        assert.strictEqual(circuitView({ circuitState: 'open' }, now), 'open');
        assert.strictEqual(circuitView({ circuitState: 'open', circuitRetryAt: '2026-12-27T10:30:00Z' }, now), 'open');
        assert.strictEqual(circuitView({ circuitState: 'open', circuitRetryAt: '2026-12-27T09:30:00Z' }, now), 'half-open');
    });

    test('detailFields marks secrets and falls back to raw keys', function (assert) {
        let connector = { configFields: [{ name: 'appId', label: 'App ID', type: 'string' }, { name: 'key', label: 'Key', type: 'text', secret: true }] };
        let connection = { config: { appId: '1' }, credentials: { key: { isSet: true } } };
        let rows = detailFields(connector, connection);
        assert.strictEqual(rows[0].value, '1');
        assert.true(rows[1].secret);
        assert.true(rows[1].isSet);
        let raw = detailFields(undefined, connection);
        assert.deepEqual(raw.map((row) => [row.label, row.secret]), [['appId', false], ['key', true]]);
    });

    test('firstMessage reads Gaia\'s first message', function (assert) {
        assert.strictEqual(firstMessage({ errors: [{ detail: 'Adapter operation failed' }, { detail: 'Refused' }] }), 'Refused');
        assert.strictEqual(firstMessage({ errors: [] }), undefined);
    });
});
