import { Factory } from 'miragejs';

export default Factory.extend({
    key: 'github',
    triggers: () => [{ eventType: 'push', payloadSchema: {} }, { eventType: 'pull_request', payloadSchema: {} }],
    operations: () => [
        { name: 'issue.create', sideEffectClass: 'external_write', inputSchema: { properties: { title: {}, body: {} } }, outputSchema: {}, businessOutcomes: ['created', 'duplicate'], idempotent: false },
        { name: 'issue.get', sideEffectClass: 'external_read', inputSchema: { properties: { number: {} } }, outputSchema: {}, businessOutcomes: [], idempotent: true }
    ],
    name: 'GitHub',
    version: '1'
});
