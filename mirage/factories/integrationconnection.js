import { Factory } from 'miragejs';

export default Factory.extend({
    name: (i) => `Connection ${i}`,
    connectorKey: 'github',
    connectorVersion: '1',
    status: 'active',
    disabledReason: null,
    failureStreak: 0,
    circuitState: 'closed',
    circuitRetryAt: null,
    dateModified: '2026-12-20 10:00:00',
    modifiedUserName: 'Admin'
});
