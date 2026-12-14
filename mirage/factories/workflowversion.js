import { Factory } from 'miragejs';

export default Factory.extend({
    workflowId: null,
    number(i) {
        return i + 1;
    },
    graph: () => ({ nodes: [], edges: [] }),
    graphHash: null,
    publishedBy: null,
    publishedAt: () => new Date().toISOString()
});
