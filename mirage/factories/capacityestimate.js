import { Factory } from 'miragejs';

export default Factory.extend({
    workflowId: null,
    workflowVersionId: null,
    verdict: () => ({ verdict: 'fits', advice: [], notes: [] })
});
