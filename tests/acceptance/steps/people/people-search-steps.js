import { click, fillIn, triggerKeyEvent, waitUntil } from '@ember/test-helpers';
import steps from '../steps';

const SEARCH_INPUT = '[data-people-search] input';

function texts(selector) {
    return [...document.querySelectorAll(selector)].map(node => node.textContent.trim());
}

function resultNames(kind) {
    return texts(`[data-people-result="${kind}"] [data-people-name]`);
}

function split(names) {
    return names.split(',').map(name => name.trim());
}

export const given = function () {
    return [
        {
            "The project members are $names": (assert, ctx) => async function (names) {
                let project = server.schema.projects.find(ctx.get('currentProject').id);
                let users = split(names).map(name => server.schema.users.findBy({ name }));
                project.update({ members: users });
                assert.ok(true, `The project members are ${names}`);
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User searches the people for $term": (assert) => async function (term) {
                await fillIn(SEARCH_INPUT, term);
                await waitUntil(() => !document.querySelector('[data-people-search-loading]'));
                assert.ok(true, `User searches for ${term}`);
            }
        },
        {
            "User presses $key in the people search": (assert) => async function (key) {
                await triggerKeyEvent(SEARCH_INPUT, 'keydown', key);
                assert.ok(true, `${key} pressed`);
            }
        },
        {
            "User presses Enter in the people search": (assert) => async function () {
                await triggerKeyEvent(SEARCH_INPUT, 'keydown', 'Enter');
                assert.ok(true, 'Enter pressed');
            }
        },
        {
            "User picks the people search result $name": (assert) => async function (name) {
                let result = [...document.querySelectorAll('[data-people-result]')]
                    .find(node => node.querySelector('[data-people-name]').textContent.trim() === name);
                await click(result);
                assert.ok(true, `User picks ${name}`);
            }
        },
        {
            "User empties the people search box": (assert) => async function () {
                await fillIn(SEARCH_INPUT, '');
                assert.ok(true, 'User empties the search box');
            }
        },
        {
            "User clears the people search": (assert) => async function () {
                await click('[data-btn="clear-people-search"]');
                assert.ok(true, 'User clears the search');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The highlighted people search result is $name": (assert) => async function (name) {
                let active = texts('[data-people-result].is-active [data-people-name]');
                assert.deepEqual(active, [name], 'the highlighted result');
            }
        },
        {
            "The people search shows the people $names": (assert) => async function (names) {
                assert.deepEqual(resultNames('person'), split(names), 'people to start with');
            }
        },
        {
            "The people search shows the threads $names": (assert) => async function (names) {
                assert.deepEqual(resultNames('thread'), split(names), 'your threads');
            }
        },
        {
            "The people search shows no threads": (assert) => async function () {
                assert.deepEqual(resultNames('thread'), [], 'no threads');
            }
        },
        {
            "The people search shows no people": (assert) => async function () {
                assert.deepEqual(resultNames('person'), [], 'no people');
            }
        },
        {
            "The people search says no one matches": (assert) => async function () {
                assert.ok(document.querySelector('[data-people-search-empty]'), 'no match message');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
