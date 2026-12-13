import wideTestContainer from '../../../helpers/wide-test-container';
import { click, currentURL, fillIn, settled, visit, waitFor } from '@ember/test-helpers';
import { Response } from 'miragejs';
import applyQuery from '../../../../mirage/helpers/apply-query';
import sortByFields from '../../../../mirage/helpers/model/sort-by-fields';
import steps from '../steps';
import { waitForModalClosed, OPEN_MODAL } from '../common-steps/modal-steps';

const PAGES = '[data-test-docs-pages]';

/**
 * The titles of the listed docs, in order
 */
function listedTitles() {
    return [...document.querySelectorAll(`${PAGES} [data-test-docs-item-title]`)].map(el => el.textContent.trim());
}

/**
 * Replaces the Mirage /doc handler with one that answers like the real list, after the given hook
 */
function handleDocList(before) {
    server.get('/doc', async (schema, request) => {
        let early = await before();
        if (early) {
            return early;
        }
        let docs = applyQuery(schema.docs.all(), request);
        let { sort, order } = request.queryParams;
        return sort ? sortByFields(sort, order, docs) : docs;
    });
}

export const given = function () {
    return [
        {
            "The docs of the project are\n$table": (assert, ctx) => async function (table) {
                let project = ctx.get('currentProject');
                table.forEach(row => {
                    server.create('doc', { projectId: project.id, title: row.title, dateModified: row.dateModified });
                });
                assert.ok(true, `${table.length} docs exist`);
            }
        },
        {
            "The docs list is held while loading": (assert, ctx) => async function () {
                handleDocList(() => new Promise(resolve => ctx.set('releaseDocList', () => resolve(null))));
                assert.ok(true, 'the docs list is held');
            }
        },
        {
            "Gaia refuses to create docs with $status": (assert) => async function (status) {
                server.post('/doc', () => new Response(Number(status), {}, { status: 'ERROR', messages: ['You cannot create docs here'], error: 'Refused' }));
                assert.ok(true, `creating a doc answers ${status}`);
            }
        },
        {
            "The docs list fails to load": (assert, ctx) => async function () {
                ctx.set('docListFails', true);
                handleDocList(async () => ctx.get('docListFails')
                    ? new Response(500, {}, { errors: [{ status: '500', title: 'Internal Server Error' }] })
                    : null);
                assert.ok(true, 'the docs list requests fail');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the docs of the project": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                wideTestContainer();
                await visit(`/app/project/${project.shortCode}/docs`);
                assert.ok(true, 'User opens the docs of the project');
            }
        },
        {
            "User opens the docs of the project without waiting": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                wideTestContainer();
                visit(`/app/project/${project.shortCode}/docs`);
                await waitFor('[data-test-docs-skeleton]');
                assert.ok(true, 'User opens the docs of the project without waiting');
            }
        },
        {
            "The docs list finishes loading": (assert, ctx) => async function () {
                ctx.get('releaseDocList')();
                await settled();
                assert.ok(true, 'the docs list finished loading');
            }
        },
        {
            "The docs list loads again": (assert, ctx) => async function () {
                ctx.set('docListFails', false);
                assert.ok(true, 'the docs list requests succeed');
            }
        },
        {
            "User retries loading the docs": (assert) => async function () {
                await click('[data-test-docs-retry]');
                assert.ok(true, 'User retries loading the docs');
            }
        },
        {
            "User clicks New doc in the list": (assert) => async function () {
                await click('[data-test-docs-new]');
                assert.ok(true, 'User clicks New doc in the list');
            }
        },
        {
            "User clicks New doc in the welcome state": (assert) => async function () {
                await click('[data-test-docs-welcome-new]');
                assert.ok(true, 'User clicks New doc in the welcome state');
            }
        },
        {
            "User creates a doc titled \"$title\"": (assert) => async function (title) {
                await fillIn('dialog.app-ui-modal[open] [data-field="doc.title"] input', title);
                await click('dialog.app-ui-modal[open] [data-btn="save"]');
                assert.ok(true, `User creates a doc titled ${title}`);
            }
        },
        {
            "User searches the docs for \"$text\"": (assert) => async function (text) {
                await fillIn(`${PAGES} .field-search__input`, text);
                assert.ok(true, `User searches the docs for ${text}`);
            }
        },
        {
            "User opens the project overview": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                wideTestContainer();
                await visit(`/app/project/${project.shortCode}`);
                assert.ok(true, 'User opens the project overview');
            }
        },
        {
            "User clicks the Docs entry of the sidebar": (assert) => async function () {
                await click('.app-ui-nav-bar [data-navigation-module="Docs"] > a');
                assert.ok(true, 'User clicks the Docs entry of the sidebar');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The doc pane's head says Docs": (assert) => async function () {
                assert.dom('[data-test-split-head="doc"] [data-test-split-title]').hasText('Docs');
            }
        },
        {
            "The docs are listed in the order \"$titles\"": (assert) => async function (titles) {
                assert.deepEqual(listedTitles(), titles.split(',').map(title => title.trim()), 'docs order');
            }
        },
        {
            "The Pages pane counts $count docs": (assert) => async function (count) {
                assert.dom('[data-docs-pages-pane]').includesText(count, `the pane counts ${count}`);
            }
        },
        {
            "The Docs index asks the user to pick a doc": (assert) => async function () {
                assert.dom('[data-test-docs-pick]').exists();
            }
        },
        {
            "The Docs index shows the welcome state": (assert) => async function () {
                assert.dom('[data-test-docs-welcome]').includesText('Welcome to Docs');
            }
        },
        {
            "The Pages list says it has no docs yet": (assert) => async function () {
                assert.dom('[data-test-docs-empty]').hasText('No docs yet');
            }
        },
        {
            "The Pages list says it has no matching docs": (assert) => async function () {
                assert.dom('[data-test-docs-no-match]').hasText('No docs match');
            }
        },
        {
            "The Pages list shows skeleton rows": (assert) => async function () {
                assert.dom('[data-test-docs-skeleton]').exists();
            }
        },
        {
            "The Pages list shows the error": (assert) => async function () {
                assert.dom('[data-test-docs-error]').exists();
                assert.dom('[data-test-docs-retry]').exists();
            }
        },
        {
            "The New doc dialog is closed": (assert) => async function () {
                await waitForModalClosed(OPEN_MODAL);
                assert.dom('dialog.app-ui-modal[open]').doesNotExist();
            }
        },
        {
            "The new doc \"$title\" is open and on top of the list": (assert) => async function (title) {
                assert.dom('[data-test-docs-item-title]').hasText(title, 'the new doc is first in the list');
                assert.ok(currentURL().includes('/docs/'), 'the doc route is open');
                assert.dom('[data-docs-doc-pane]').includesText(title);
            }
        },
        {
            "The New doc dialog shows the error \"$text\"": (assert) => async function (text) {
                assert.dom('dialog.app-ui-modal[open] [data-test-new-doc-error]').includesText(text);
                assert.dom('dialog.app-ui-modal[open]').exists('the dialog stays open');
            }
        },
        {
            "The Docs area is open": (assert) => async function () {
                assert.dom('[data-docs-split]').exists();
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
