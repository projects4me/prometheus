import { Factory } from 'miragejs';

export default Factory.extend({
    name(i) {
        return `Skill ${i + 1}`;
    },
    version: '1',
    content: '# Skill',
    workspaceId: null
});
