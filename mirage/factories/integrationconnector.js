import { Factory } from 'miragejs';

export default Factory.extend({
    key: 'github',
    triggers: () => [{ eventType: 'push', payloadSchema: {} }, { eventType: 'pull_request', payloadSchema: {} }],
    name: 'GitHub',
    version: '1',
    latest: true,
    authTypes: () => ['github_app'],
    configFields: () => [
        { name: 'appId', label: 'App ID', type: 'string', required: true, secret: false },
        { name: 'privateKey', label: 'Private key', type: 'text', required: true, secret: true }
    ],
    requiredScopes: () => ['contents:write', 'issues:write'],
    operations: () => [{ name: 'create_release' }, { name: 'create_tag' }, { name: 'comment_issue' }],
    triggers: () => [{ eventType: 'push' }]
});
