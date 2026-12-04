import { Factory } from 'miragejs';
import * as date from '../helpers/getDate';
import _ from 'lodash';

export default Factory.extend({
    docId() {
        return (_.random(1, 10)).toString();
    },
    projectId() {
        return (_.random(1, 10)).toString();
    },
    kind: 'ask',
    prompt: 'Make this section shorter',
    blockIds: () => [],
    requestedBy() {
        return (_.random(1, 10)).toString();
    },
    status: 'queued',
    reason: null,
    dateCreated() {
        return date.createdDate(1, 2);
    },
    dateFinished: null
});
