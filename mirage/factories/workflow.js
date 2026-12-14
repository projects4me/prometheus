import { Factory } from 'miragejs';

export default Factory.extend({
    workspaceId: null,
    name(i) {
        return `Workflow ${i + 1}`;
    },
    description: null,
    status: 'Draft',
    kind: 'business',
    scope: '[]',
    version: 0,
    allowWorkflowTriggers: false,
    selfTriggerLimit: 0
});
