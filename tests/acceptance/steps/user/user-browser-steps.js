/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { click, currentURL, fillIn, focus, settled, visit } from '@ember/test-helpers';
import steps from '../steps';
import { runSearch } from '../ez-search-run';

const BROWSER = '[data-user-browser]';
const LIST_PANE = '[data-user-list-pane]';
const INPUT = `${BROWSER} [data-field="ez-search-input"] input, ${BROWSER} input[data-field="ez-search-input"]`;

/**
 * The user of the given name in the Mirage database
 *
 * @param {String} name
 * @returns {Object}
 */
function userNamed(name) {
    return server.schema.users.findBy({ name });
}

/**
 * The browser row selector of the user of the given name
 *
 * @param {String} name
 * @returns {String}
 */
function rowOf(name) {
    return `${BROWSER} [data-user="${userNamed(name).id}"]`;
}

/**
 * The names of the listed users, in the order shown
 *
 * @returns {Array<String>}
 */
function listedNames() {
    return [...document.querySelectorAll(`${BROWSER} [data-user-field="name"]`)].map(el => el.textContent.trim());
}

export const given = function () {
    return [
        {
            "The users in the browser are\n$table": (assert) => async function (table) {
                // Only these users are listed: the default scenario's ones are removed, except the logged in one
                let loggedIn = String(server.db.users[0]?.id);
                server.schema.users.all().models
                    .filter(user => String(user.id) !== loggedIn)
                    .forEach(user => user.destroy());
                // the factory's afterCreate names every user after its id, so the name is set after creating
                table.forEach(row => server.create('user', { email: row.email, accountStatus: row.accountStatus }).update({ name: row.name }));
                assert.ok(true, `${table.length} users created`);
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the users page": (assert) => async function () {
                await visit('/app/user');
                assert.ok(currentURL().startsWith('/app/user'), `User opens the users page: ${currentURL()}`);
            }
        },
        {
            "User opens the user $name": (assert) => async function (name) {
                await click(rowOf(name));
                assert.ok(true, `User opens the user ${name}`);
            }
        },
        {
            "User marks the user list": (assert) => async function () {
                // the marker lives on the DOM node, so a list that is torn down and built again loses it
                document.querySelector(LIST_PANE).dataset.testMarked = 'true';
                assert.dom(LIST_PANE).exists('the user list is marked');
            }
        },
        {
            'User types "$text" in the user search bar and presses Enter': () => async function (text) {
                await focus(INPUT);
                await fillIn(INPUT, text);
                await runSearch(INPUT);
                await settled();
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The user $name is open": (assert) => async function (name) {
                let id = userNamed(name).id;
                assert.ok(currentURL().startsWith(`/app/user/${id}`), `${currentURL()} opens ${name}`);
                assert.dom(`${rowOf(name)}.quick-list-item.is-active`).exists(`${name} is the active row`);
            }
        },
        {
            "The user list is the marked one": (assert) => async function () {
                assert.dom(`${LIST_PANE}[data-test-marked="true"]`).exists('the list pane was kept, not rendered again');
            }
        },
        {
            "The user browser lists $names": (assert) => async function (names) {
                assert.deepEqual(listedNames(), names.split(', '));
            }
        },
        {
            "The user row $name shows the email $email": (assert) => async function (name, email) {
                assert.dom(`${rowOf(name)} [data-user-field="email"]`).hasText(email);
            }
        },
        {
            "The user row $name shows the status $status": (assert) => async function (name, status) {
                assert.dom(`${rowOf(name)} [data-user-field="account-status"]`).hasText(status);
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
