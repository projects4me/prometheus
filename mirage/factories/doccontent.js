import { Factory } from 'miragejs';
import { faker } from '@faker-js/faker';
import * as date from '../helpers/getDate';
import _ from 'lodash';

const html = '<h1>Overview</h1><p>This page explains how the team works.</p>'
    + '<h2>Steps</h2><ul><li>Open the project</li><li>Pick a doc</li><li>Start writing</li></ul>'
    + '<h2>Notes</h2><p>Keep it short and link to the issue.</p>';

export default Factory.extend({
    docId() {
        return (_.random(1, 10)).toString();
    },
    projectId() {
        return (_.random(1, 10)).toString();
    },
    html,
    plainText: 'Overview This page explains how the team works. Steps Open the project Pick a doc Start writing Notes Keep it short and link to the issue.',
    byteSize: 160,
    createdUser() {
        return (_.random(1, 10)).toString();
    },
    createdUserName() {
        return faker.person.fullName();
    },
    modifiedUser() {
        return (_.random(1, 10)).toString();
    },
    modifiedUserName() {
        return faker.person.fullName();
    },
    dateCreated() {
        return date.createdDate(10, 20);
    },
    dateModified() {
        return date.modifiedDate(1, 5);
    }
});
