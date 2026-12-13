import { click, currentURL, waitUntil } from '@ember/test-helpers';
import openDetails from '../conversation/open-details';
import steps from '../steps';
import { chooseOption, openSelect, searchSelect } from 'prometheus/tests/helpers/select';
import { fillIn } from '@ember/test-helpers';
import { waitForModalClosed } from '../common-steps/modal-steps';

const split = (names) => names.split(',').map((name) => name.trim());

function roomNamed(name) {
    return server.schema.chatrooms.findBy({ subject: name });
}

function shownMembers() {
    return [...document.querySelectorAll('[data-members-box] [data-member] [data-member-name]')]
        .map((node) => node.textContent.trim());
}

export const given = function () {
    return [
        {
            "The group $name has the members $names": (assert, ctx) => async function (name, names) {
                let users = split(names).map((userName) => server.schema.users.findBy({ name: userName }));
                let room = server.create('chatroom', {
                    roomType: 'group', subject: name, projectId: ctx.get('currentProject').id,
                    dateModified: '2026-10-31 10:00:00', createdUser: String(users[0].id), conversers: users
                });
                users.forEach((user) => server.create('converser', { chatRoomId: room.id, userId: user.id }));
                assert.ok(true, `group ${name} exists`);
            }
        },
        {
            "The group $name is linked to the issue $subject": (assert) => async function (name, subject) {
                let issue = server.schema.issues.findBy({ subject });
                roomNamed(name).update({ issueId: issue.id });
                assert.ok(true, 'linked');
            }
        },
        {
            "The project has the issue $subject": (assert, ctx) => async function (subject) {
                server.create('issue', { subject, projectId: ctx.get('currentProject').id, id: 77, issueNumber: 77 });
                assert.ok(true, `issue ${subject} exists`);
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User adds the people $names to the group": (assert) => async function (names) {
                await openDetails();
                await click('[data-add="people"]');
                await waitUntil(() => document.querySelector('.threads-add-people-modal'));
                for (let name of split(names)) {
                    await chooseOption('.threads-add-people-modal [data-field="group.addMembers"]', name);
                }
                await click('.threads-add-people-modal [data-btn="add-people"]');
                assert.ok(true, 'add clicked');
            }
        },
        {
            "User renames the group to $name": (assert) => async function (name) {
                await openDetails();
                await click('[data-btn="rename-group"]');
                await waitUntil(() => document.querySelector('.threads-rename-modal'));
                await fillIn('.threads-rename-modal [data-field="group.rename"] input', name);
                await click('.threads-rename-modal [data-btn="rename-group-save"]');
                await waitForModalClosed('.threads-rename-modal');
                assert.ok(true, `renamed to ${name}`);
            }
        },
        {
            "User leaves the group": (assert) => async function () {
                await openDetails();
                await click('[data-btn="leave-group"]');
                await waitUntil(() => document.querySelector('[data-test-confirm-prompt]'));
                await click('[data-test-confirm-prompt] [data-btn="save"]');
                assert.ok(true, 'left');
            }
        },
        {
            "User links the issue $subject": (assert) => async function () {
                await openDetails();
                await click('[data-btn="link-issue"]');
                await waitUntil(() => document.querySelector('.threads-link-issue-modal'));
                let field = '.threads-link-issue-modal [data-field="group.linkedIssue"]';
                await openSelect(field);
                await searchSelect(field, '77');
                await chooseOption(field, '#77');
                await click('.threads-link-issue-modal [data-btn="link-issue-save"]');
                await waitForModalClosed('.threads-link-issue-modal');
                assert.ok(true, 'linked');
            }
        },
        {
            "User clears the linked issue": (assert) => async function () {
                await openDetails();
                await click('[data-btn="clear-linked-issue"]');
                await waitUntil(() => !document.querySelector('[data-linked-issue-key]'));
                assert.ok(true, 'cleared');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The details pane lists the members $names": (assert) => async function (names) {
                await openDetails();
                await waitUntil(() => shownMembers().length === split(names).length);
                assert.deepEqual(shownMembers().sort(), split(names).sort(), 'members');
            }
        },
        {
            "The details pane marks $name as the one who started it": (assert) => async function (name) {
                await openDetails();
                let creator = document.querySelector('[data-member-creator]');
                assert.ok(creator, 'marked');
                assert.ok(creator.closest('[data-member]').textContent.includes(name), 'the creator');
            }
        },
        {
            "The details pane shows no member list": (assert) => async function () {
                await waitUntil(() => document.querySelector('[data-people-details]'));
                assert.notOk(document.querySelector('[data-members-box]'), 'no members box');
            }
        },
        {
            "The details pane shows the linked issue box and the tags box": (assert) => async function () {
                assert.ok(document.querySelector('[data-people-details] [data-linked-issue-box]'), 'linked issue');
                assert.ok(document.querySelector('[data-people-details] [data-tags-box]'), 'tags');
            }
        },
        {
            "The add people dialog shows an error": (assert) => async function () {
                await waitUntil(() => document.querySelector('[data-test-add-people-error]'));
                assert.ok(true, 'error shown');
            }
        },
        {
            "The people list is shown": (assert) => async function () {
                await waitUntil(() => currentURL().match(/\/people(\?.*)?$/), { timeout: 5000 });
                assert.ok(true, 'list');
            }
        },
        {
            "The linked issue of the group $name is $subject": (assert) => async function (name, subject) {
                let issue = server.schema.issues.findBy({ subject });
                await waitUntil(() => document.querySelector('[data-linked-issue-subject]'));
                assert.equal(String(roomNamed(name).issueId), String(issue.id), 'saved issueId');
                assert.equal(document.querySelector('[data-linked-issue-subject]').textContent.trim(), subject, 'shown');
            }
        },
        {
            "The group $name has no linked issue": (assert) => async function (name) {
                assert.notOk(roomNamed(name).issueId, 'cleared issueId');
                assert.notOk(document.querySelector('[data-linked-issue-key]'), 'not shown');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
