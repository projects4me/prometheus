import { Factory } from 'miragejs';

export default Factory.extend({
    key: 'github',
    triggers: () => [{ eventType: 'push', payloadSchema: {} }, { eventType: 'pull_request', payloadSchema: {} }],
    name: 'GitHub',
    version: '1'
});
