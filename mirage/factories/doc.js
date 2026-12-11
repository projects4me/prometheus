import { Factory } from 'miragejs';
import { faker } from '@faker-js/faker';
import * as date from '../helpers/getDate';
import _ from 'lodash';

const titles = ['Onboarding guide', 'Release checklist', 'Architecture overview', 'Meeting notes', 'API conventions', 'Support runbook'];

export default Factory.extend({
    projectId() {
        return (_.random(1, 10)).toString();
    },
    title(i) {
        return `${titles[i % titles.length]} ${i + 1}`;
    },
    ownerId() {
        return (_.random(1, 10)).toString();
    },
    locked: false,
    aiMode: 'asked',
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
