import { click, fillIn, visit } from '@ember/test-helpers';
import steps from '../steps';
import { openList } from '../conversation/open-details';
import directKey from 'prometheus/utils/chat/direct-key';

const PANE = '[data-people-thread]';

function roomNamed(name) {
    return server.schema.chatrooms.all().models.find(room => {
        if (room.roomType === 'group') return room.subject === name;
        return server.schema.users.find(room.directUserId)?.name === name;
    });
}

function shownMessages() {
    return [...document.querySelectorAll(`${PANE} [data-thread-comments] .conversation-ui-comment-frame__body`)].map(node => {
        let body = node.cloneNode(true);
        body.querySelector('.conversation-ui-comment-frame__header')?.remove();
        return body.textContent.trim();
    });
}


async function openThread(room, ctx) {
    await visit(`/app/project/${ctx.get('currentProject').shortCode}/people/${room.id}`);
    await openList();
}

export const given = function () {
    return [
        {
            "The people thread $name has the messages $messages": (assert) => async function (name, messages) {
                let room = roomNamed(name);
                messages.split(',').map(text => text.trim()).forEach((text, index) => {
                    server.create('comment', {
                        relatedId: room.id, relatedTo: 'chatrooms', comment: text,
                        dateCreated: `2026-10-30 10:00:${String(index).padStart(2, '0')}`
                    });
                });
                assert.ok(true, 'messages exist');
            }
        },
        {
            "The people thread $name has $count long messages": (assert) => async function (name, count) {
                let room = roomNamed(name);
                for (let index = 0; index < Number(count); index++) {
                    server.create('comment', {
                        relatedId: room.id, relatedTo: 'chatrooms', comment: `Message ${index} ${'lorem ipsum '.repeat(20)}`,
                        dateCreated: `2026-10-30 10:${String(Math.floor(index / 60)).padStart(2, '0')}:${String(index % 60).padStart(2, '0')}`
                    });
                }
                assert.ok(true, `${count} long messages exist`);
            }
        },
        {
            "The people thread $name has Gaia's direct key": (assert, ctx) => async function (name) {
                let room = roomNamed(name);
                room.update({ directKey: directKey(ctx.get('currentUser').id, room.directUserId) });
                assert.ok(true, 'direct key set');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the people thread $name": (assert, ctx) => async function (name) {
                await openThread(roomNamed(name), ctx);
                assert.ok(true, `User opens ${name}`);
            }
        },
        {
            "User opens the people draft for $name": (assert, ctx) => async function (name) {
                let user = server.schema.users.findBy({ name });
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/people/new/${user.id}`);
                await openList();
                assert.ok(true, `User opens the draft for ${name}`);
            }
        },
        {
            "User sends the people message $text": (assert) => async function (text) {
                await fillIn(`${PANE} .conversation-ui-comment-composer__field div[contenteditable="true"]`, text);
                await click(`${PANE} .conversation-ui-comment-composer__field button.app-ui-button--primary`);
                assert.ok(true, `User sends ${text}`);
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The people thread head shows $name": (assert) => async function (name) {
                assert.equal(document.querySelector('[data-people-thread-name]')?.textContent.trim(), name, 'head name');
            }
        },
        {
            "The people thread messages are $messages": (assert) => async function (messages) {
                assert.deepEqual(
                    shownMessages(),
                    messages.split(',').map(text => text.trim()),
                    'messages, oldest first'
                );
            }
        },
        {
            "The people pane says it is the start of the thread with $name": (assert) => async function (name) {
                assert.equal(
                    document.querySelector('[data-people-draft-hint]')?.textContent.trim(),
                    `This is the start of your thread with ${name}. Only the two of you see it.`,
                    'draft hint'
                );
            }
        },
        {
            "The people list shows $name as the new thread": (assert) => async function (name) {
                let draft = document.querySelector('[data-people-draft]');
                assert.ok(draft, 'draft row');
                assert.ok(draft.textContent.includes(name), 'name');
                assert.ok(draft.textContent.includes('New thread'), 'New thread label');
            }
        },
        {
            "No people thread is saved": (assert) => async function () {
                assert.equal(server.schema.chatrooms.all().length, 0, 'no chat room');
                assert.equal(server.schema.comments.all().length, 0, 'no comment');
            }
        },
        {
            "$count people thread is saved": (assert) => async function (count) {
                assert.equal(server.schema.chatrooms.all().length, Number(count), 'chat rooms');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
