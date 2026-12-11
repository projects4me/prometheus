import { click, visit, settled } from '@ember/test-helpers';
import steps from '../steps';
import { openList } from '../conversation/open-details';

const BROWSER = '[data-people-browser]';

function texts(selector) {
    return [...document.querySelectorAll(selector)].map(node => node.textContent.trim());
}

function row(name) {
    return [...document.querySelectorAll(`${BROWSER} [data-people-room]`)]
        .find(node => node.querySelector('[data-people-name]').textContent.trim() === name);
}

function selected() {
    return document.querySelector('[data-threads-view-switch] [aria-checked="true"]')?.textContent.trim();
}

export const given = function () {
    return [
        {
            "The people threads of the project are\n$table": (assert, ctx) => async function (table) {
                let projectId = ctx.get('currentProject').id;
                table.forEach(item => {
                    if (item.roomType === 'direct') {
                        let user = server.schema.users.findBy({ name: item.name });
                        server.create('chatroom', {
                            roomType: 'direct', subject: null, projectId, dateModified: item.dateModified,
                            directUserId: user.id, directUser: user
                        });
                    } else {
                        server.create('chatroom', {
                            roomType: 'group', subject: item.name, projectId, dateModified: item.dateModified
                        });
                    }
                });
                assert.ok(true, `${table.length} people threads exist`);
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the people threads of the project": (assert, ctx) => async function () {
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/people`);
                await openList();
                assert.ok(true, 'User opens the people threads');
            }
        },
        {
            "User switches the thread view to $view": (assert) => async function (view) {
                let option = [...document.querySelectorAll('[data-threads-view-switch] [data-test-segmented-option]')]
                    .find(node => node.textContent.trim() === view);
                await click(option);
                await openList();
                await settled();
                assert.ok(true, `User switches to ${view}`);
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The people list rows are $names": (assert) => async function (names) {
                assert.deepEqual(texts(`${BROWSER} [data-people-name]`), names.split(',').map(name => name.trim()), 'rows, newest first');
            }
        },
        {
            "The people thread $name is $kind": (assert) => async function (name, kind) {
                assert.equal(row(name)?.dataset.peopleRoomType, kind, `${name} is ${kind}`);
            }
        },
        {
            "The people pane asks to find someone to talk to": (assert) => async function () {
                assert.ok(document.querySelector('[data-people-empty]'), 'the index pane shows the find prompt');
                assert.ok(document.querySelector('[data-people-empty] [data-test-empty-state-title]').textContent.includes('Find someone to talk to'), 'title');
            }
        },
        {
            "The New group button is inactive": (assert) => async function () {
                assert.ok(document.querySelector('[data-btn="newGroup"]').disabled, 'disabled');
            }
        },
        {
            "The people list is empty": (assert) => async function () {
                assert.ok(document.querySelector(`${BROWSER} [data-test-quick-list-empty]`), 'empty state');
                assert.equal(document.querySelectorAll(`${BROWSER} [data-people-room]`).length, 0, 'no rows');
            }
        },
        {
            "The thread view switch shows $view as selected": (assert) => async function (view) {
                assert.equal(selected(), view, `${view} is selected`);
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
