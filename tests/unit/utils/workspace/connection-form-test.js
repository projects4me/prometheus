import { module, test } from 'qunit';
import {
    buildPayload,
    connectorFields,
    fieldOfMessage,
    hasTriggers,
    initialValues,
    missingRequired,
    offeredConnectors,
    sortErrors,
    webhookUrl
} from 'prometheus/utils/workspace/connection-form';

const GITHUB = {
    key: 'github',
    name: 'GitHub',
    version: '1',
    triggers: [{ eventType: 'push' }],
    configFields: [
        { name: 'appId', label: 'App ID', type: 'int', required: true, secret: false },
        { name: 'host', label: 'Host', type: 'string', required: false, secret: false },
        { name: 'enterprise', label: 'Enterprise', type: 'bool', required: false, secret: false },
        { name: 'privateKey', label: 'Key', type: 'text', required: true, secret: true }
    ]
};

module('Unit | Utility | workspace/connection-form', function () {
    test('offers the latest versions only', function (assert) {
        let list = [{ key: 'a', latest: false }, { key: 'a', latest: true }, { key: 'b' }];
        assert.strictEqual(offeredConnectors(list).length, 2);
    });

    test('maps the field types to input kinds', function (assert) {
        assert.deepEqual(connectorFields(GITHUB).map((field) => field.kind), ['number', 'text', 'switch', 'textarea']);
    });

    test('starts with the connector name and empty values', function (assert) {
        assert.deepEqual(initialValues(GITHUB), { name: 'GitHub', fields: { appId: '', host: '', enterprise: false, privateKey: '' } });
    });

    test('sends plain fields to config and secrets to credentials, leaving blank optionals out', function (assert) {
        let payload = buildPayload(GITHUB, { appId: '42', host: '', enterprise: true, privateKey: 'pem' });
        assert.deepEqual(payload, { config: { appId: 42, enterprise: true }, credentials: { privateKey: 'pem' } });
    });

    test('lists the required fields left empty', function (assert) {
        assert.deepEqual(missingRequired(GITHUB, { name: ' ', fields: { appId: '', privateKey: '' } }), ['name', 'config.appId', 'credentials.privateKey']);
        assert.deepEqual(missingRequired(GITHUB, { name: 'x', fields: { appId: '1', privateKey: 'k' } }), []);
    });

    test('reads the field of a Gaia message', function (assert) {
        assert.strictEqual(fieldOfMessage('config needs the field appId.'), 'config.appId');
        assert.strictEqual(fieldOfMessage('credentials needs the secret privateKey.'), 'credentials.privateKey');
        assert.strictEqual(fieldOfMessage('config field appId must be of type int.'), 'config.appId');
        assert.strictEqual(fieldOfMessage('Name is already taken in this workspace.'), 'name');
        assert.strictEqual(fieldOfMessage('Something else'), null);
    });

    test('sorts the errors of a failed save', function (assert) {
        let sorted = sortErrors({ errors: [{ detail: 'config needs the field appId.' }, { detail: 'Boom' }, { detail: 'Adapter operation failed' }] });
        assert.deepEqual(sorted, { fields: { 'config.appId': 'config needs the field appId.' }, general: ['Boom'], forbidden: false });
        assert.true(sortErrors({ statusCode: 403, errors: 'Forbidden' }).forbidden);
    });

    test('knows connectors with triggers and builds the webhook URL', function (assert) {
        assert.true(hasTriggers(GITHUB));
        assert.false(hasTriggers({ triggers: [] }));
        assert.strictEqual(webhookUrl('https://api.x/', '/api/v1/hook?a=1'), 'https://api.x/api/v1/hook?a=1');
    });
});
