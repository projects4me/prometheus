import { Factory } from 'miragejs';

export default Factory.extend({
    name(i) {
        return `Toolserver ${i + 1}`;
    },
    kind: 'mcp',
    workspaceId: null
});
