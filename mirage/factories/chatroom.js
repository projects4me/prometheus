import { Factory, trait } from 'miragejs';
import { faker } from '@faker-js/faker';
import * as date from '../helpers/getDate';
import _ from 'lodash';

export default Factory.extend({
    subject(i) {
        return `chatroom test ${i}`;
    },
    dateCreated() {
        return date.createdDate(20, 30);
    },
    dateModified() {
        return date.modifiedDate(1, 10);
    },
    createdUser() {
        return (_.random(1, 10)).toString();
    },
    modifiedUser() {
        return (_.random(1, 10)).toString();
    },
    "deleted": "0",
    status() {
        return faker.helpers.arrayElement(["active", "offline", "busy"]);
    },
    "type": "private",
    roomType: "group",
    directUserId: null,
    directKey: null,
    issueId: null,
    projectId: null,
    withDirect: trait({
        roomType: "direct",
        subject: null
    }),
    afterCreate(chatroom) {
        chatroom.update({
            "createdUserName": `User_${chatroom.createdUser}`,
            "modifiedUserName": `User_${chatroom.modifiedUser}`,
        })
    }
});
