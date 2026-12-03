import { Factory } from 'miragejs';
import { faker } from '@faker-js/faker';
import * as date from '../helpers/getDate';
import _ from 'lodash';

const html = '<h1 data-block-id="b1">Overview</h1><p data-block-id="b2">This page explains how the team works.</p>'
    + '<h2 data-block-id="b3">Steps</h2><ul data-block-id="b4"><li>Open the project</li><li>Pick a doc</li></ul>'
    + '<p data-block-id="b5">Keep it short and link to the issue.</p>';

export default Factory.extend({
    docId() {
        return (_.random(1, 10)).toString();
    },
    kind: 'auto',
    name: null,
    byteSize() {
        return html.length;
    },
    schemaVersion: 1,
    restoredFromId: null,
    html,
    createdUser() {
        return (_.random(1, 10)).toString();
    },
    createdUserName() {
        return faker.person.fullName();
    },
    dateCreated() {
        return date.createdDate(1, 6);
    }
});
