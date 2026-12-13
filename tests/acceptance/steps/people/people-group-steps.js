import { click, fillIn, currentURL, waitUntil } from '@ember/test-helpers';
import { Response } from 'miragejs';
import steps from '../steps';
import { chooseOption } from 'prometheus/tests/helpers/select';
import { waitForModalClosed } from '../common-steps/modal-steps';

const MODAL = '.threads-new-group-modal';

export const given = function () {
    return [
        {
            "Adding the member $name to a group fails": (assert) => async function (name) {
                let user = server.schema.users.findBy({ name });
                server.post('/converser', (schema, request) => {
                    let attributes = JSON.parse(request.requestBody).data.attributes;
                    if (String(attributes.userId) === String(user.id) && !server.db.__converserFixed) {
                        return new Response(500, {}, { errors: [{ status: '500', title: 'Failed' }] });
                    }
                    return server.create('converser', attributes);
                });
                server.db.__converserFixed = false;
                assert.ok(true, `Adding ${name} fails once`);
            }
        },
        {
            "Adding members to a group works again": (assert) => async function () {
                server.db.__converserFixed = true;
                assert.ok(true, 'fixed');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the New group dialog": (assert) => async function () {
                await click('[data-btn="newGroup"]');
                await waitUntil(() => document.querySelector(MODAL));
                assert.ok(true, 'dialog open');
            }
        },
        {
            "User names the group $name": (assert) => async function (name) {
                await fillIn(`${MODAL} [data-field="group.name"] input`, name);
                assert.ok(true, `named ${name}`);
            }
        },
        {
            "User adds the group member $name": (assert) => async function (name) {
                await chooseOption(`${MODAL} [data-field="group.members"]`, name);
                assert.ok(true, `added ${name}`);
            }
        },
        {
            "User creates the group": (assert) => async function () {
                await click(`${MODAL} [data-btn="create-group"]`);
                assert.ok(true, 'create clicked');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The Create group button is inactive": (assert) => async function () {
                assert.ok(document.querySelector(`${MODAL} [data-btn="create-group"]`).disabled, 'disabled');
            }
        },
        {
            "The Create group button is active": (assert) => async function () {
                assert.notOk(document.querySelector(`${MODAL} [data-btn="create-group"]`).disabled, 'enabled');
            }
        },
        {
            "The group $name is open": (assert) => async function (name) {
                await waitForModalClosed(MODAL);
                let room = server.schema.chatrooms.findBy({ subject: name });
                assert.ok(currentURL().includes(`/people/${room.id}`), 'thread route');
                assert.equal(document.querySelector('[data-people-thread-name]')?.textContent.trim(), name, 'head name');
            }
        },
        {
            "The group $name has $count members saved": (assert) => async function (name, count) {
                let room = server.schema.chatrooms.findBy({ subject: name });
                assert.equal(server.schema.conversers.where({ chatRoomId: room.id }).models.length, Number(count), 'conversers');
            }
        },
        {
            "The New group dialog shows the error and Retry": (assert) => async function () {
                await waitUntil(() => document.querySelector('[data-test-group-error]'));
                assert.equal(document.querySelector(`${MODAL} [data-btn="create-group"]`).textContent.trim(), 'Retry', 'retry');
                assert.equal(server.schema.chatrooms.where({ subject: 'Design team' }).models.length, 1, 'group kept');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
