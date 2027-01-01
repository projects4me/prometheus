import { Factory } from 'miragejs';

export default Factory.extend({
    key: 'github',
    triggers: () => [
        { eventType: 'push', payloadSchema: {} },
        { eventType: 'pull_request', payloadSchema: {} },
        { eventType: 'issue.created', defaultMappings: { create_issue: { subject: '{{event.issue.fields.summary}}', description: '{{event.issue.key}}', priority: { expr: { map: 'event.issue.key', cases: { HIGH: 'High' } } } } }, payloadSchema: { type: 'object', properties: { issue: { type: 'object', properties: { key: { type: 'string' }, fields: { type: 'object', properties: { summary: { type: 'string' }, issuetype: { type: 'object', properties: { name: { type: 'string', 'x-options': { operation: 'issue.create', field: 'issuetype' } } } } } } } } } } }
    ],
    operations: () => [
        { name: 'issue.create', sideEffectClass: 'external_write', inputSchema: { type: 'object', required: ['title'], properties: { title: { type: 'string', title: 'Title', description: 'The issue title' }, body: { type: 'string', title: 'Body', description: 'The issue text' } } }, outputSchema: {}, businessOutcomes: ['created', 'duplicate'], idempotent: false },
        { name: 'issue.get', sideEffectClass: 'external_read', inputSchema: { type: 'object', required: ['number'], properties: { number: { type: 'integer', title: 'Number', description: 'The issue number' } } }, outputSchema: {}, businessOutcomes: [], idempotent: true }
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
