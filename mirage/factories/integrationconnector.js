import { Factory } from 'miragejs';

export default Factory.extend({
    key: 'github',
    triggers: () => [{ eventType: 'push', payloadSchema: {} }, { eventType: 'pull_request', payloadSchema: {} }],
    operations: () => [
        { name: 'issue.create', sideEffectClass: 'external_write', inputSchema: { properties: { title: {}, body: {} } }, outputSchema: {}, businessOutcomes: ['created', 'duplicate'], idempotent: false },
        { name: 'issue.get', sideEffectClass: 'external_read', inputSchema: { properties: { number: {} } }, outputSchema: {}, businessOutcomes: [], idempotent: true }
    ],
    name: 'GitHub',
    version: '1',
    latest: true,
    authTypes: () => ['github_app'],
    configFields: () => [
        { name: 'appId', label: 'App ID', type: 'string', required: true, secret: false },
        { name: 'privateKey', label: 'Private key', type: 'text', required: true, secret: true }
    ],
    webhookSetup: () => ['Create the webhook on the App', 'Paste the URL', 'Pick the events'],
    requiredScopes: () => ['contents:write', 'issues:write']
});
