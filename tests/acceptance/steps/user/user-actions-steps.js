/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { click, currentURL, visit, waitUntil } from '@ember/test-helpers';
import steps from '../steps';

const BROWSER = '[data-user-browser]';
const DETAIL = '[data-user-detail-pane]';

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
 * Clicks the confirm button of the open delete toast
 */
async function confirmToast() {
    let confirmBtn = await waitUntil(() => document.querySelector('[data-test-toast-action]'));
    await click(confirmBtn);
}

export const when = function () {
    return [
        {
            "User ticks the users $names": (assert) => async function (names) {
                for (let name of names.split(', ')) {
                    let check = document.querySelector(rowOf(name)).closest('[data-test-quick-list-row]').querySelector('[data-test-quick-list-check]');
                    await click(check);
                }
                assert.ok(true, `User ticks ${names}`);
            }
        },
        {
            "User switches the ticked users to $status": (assert) => async function () {
                await click('[data-quick-list-selection] .user-mass-actions [data-input-type="switch"]');
                assert.ok(true, 'User uses the bulk switch');
            }
        },
        {
            "User deletes the ticked users": (assert) => async function () {
                await click('[data-quick-list-selection] [data-btn="delete"]');
                await click('[data-test-confirm-prompt] [data-btn="save"]');
                assert.ok(true, 'User deletes the ticked users');
            }
        },
        {
            "User switches the open user to $status": (assert) => async function () {
                await click(`${DETAIL} [data-user-actions] [data-input-type="switch"]`);
                assert.ok(true, 'User uses the status switch of the detail pane');
            }
        },
        {
            "User deletes the open user": (assert) => async function () {
                await click(`${DETAIL} [data-user-actions] [data-btn="delete"]`);
                await confirmToast();
                assert.ok(true, 'User deletes the open user');
            }
        },
        {
            "User clicks on the new user button": (assert) => async function () {
                await click('[data-user-list-pane] [data-btn="create-user"]');
                assert.ok(true, 'User clicks the new user button');
            }
        },
        {
            "User opens the old users page $path": (assert) => async function (path) {
                await visit(path);
                assert.ok(true, `User opens ${path}`);
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The user $name is inactive": (assert) => async function (name) {
                assert.equal(userNamed(name).accountStatus, 'inactive', `${name} is inactive`);
            }
        },
        {
            "The create form is in the detail pane": (assert) => async function () {
                assert.dom(`${DETAIL} .user-create`).exists('The create form is in the detail pane');
            }
        },
        {
            "The users browser is shown": (assert) => async function () {
                assert.ok(currentURL().startsWith('/app/user'), `Redirected to ${currentURL()}`);
                assert.notOk(currentURL().includes('management') || currentURL().includes('settings'), 'The old path is gone');
                assert.dom(BROWSER).exists('The user browser is shown');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
