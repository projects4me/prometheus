import { click, currentURL, settled, waitFor, waitUntil } from '@ember/test-helpers';
import { Response } from 'miragejs';
import { openSelect, typeInSelectSearch, chooseOption } from 'prometheus/tests/helpers/select';
import { waitForModalClosed } from '../common-steps/modal-steps';
import steps from '../steps';

const PANEL = '[data-test-docs-linked-docs]';
const ROW = (doc) => `${PANEL} [data-test-docs-link="${doc.id}"]`;
const REMOVE_MODAL = '[data-test-docs-links-remove-modal]';

/** The docs the steps made, by title */
function docsOf(ctx) {
    if (!ctx.get('linkedDocsByTitle')) {
        ctx.set('linkedDocsByTitle', {});
    }
    return ctx.get('linkedDocsByTitle');
}

/** The doc the steps made with the title */
function docNamed(ctx, title) {
    let doc = docsOf(ctx)[title];
    if (!doc) {
        throw new Error(`no doc "${title}" was made`);
    }
    return doc;
}

/** Makes a doc in the project and remembers it by title */
function createDoc(ctx, project, title) {
    let doc = server.create('doc', { projectId: String(project.id), title, modifiedUserName: 'Jane Writer' });
    docsOf(ctx)[title] = doc;
    return doc;
}

/** Makes a link as Gaia stores it: both project ids from the docs */
function createLink(source, target, type) {
    server.create('doclink', { sourceDocId: String(source.id), targetDocId: String(target.id), type, projectId: String(source.projectId), targetProjectId: String(target.projectId), deleted: '0' });
}

/** Waits until the panel has finished loading */
async function panelLoaded() {
    await waitUntil(() => document.querySelector(`${PANEL} [data-test-docs-links-empty], ${PANEL} [data-test-docs-links-group], ${PANEL} [data-test-docs-links-error]`), { timeout: 3000 });
    await settled();
}

const titles = (group) => [...document.querySelectorAll(`${PANEL} [data-test-docs-links-group="${group}"] [data-test-docs-link-title]`)].map((el) => el.textContent.trim());

export const given = function () {
    return [
        {
            'The project "$name" with the code "$code" has a doc "$title"': (assert, ctx) => async function (name, code, title) {
                let project = server.schema.projects.findBy({ shortCode: code }) ?? server.create('project', { name, shortCode: code });
                createDoc(ctx, project, title);
                assert.ok(true, `doc ${title} in ${name}`);
            }
        },
        {
            'The current project has a doc "$title"': (assert, ctx) => async function (title) {
                createDoc(ctx, ctx.get('currentProject'), title);
                assert.ok(true, `doc ${title} in the current project`);
            }
        },
        {
            'That doc links to "$title" as "$type"': (assert, ctx) => async function (title, type) {
                createLink(ctx.get('currentDoc'), docNamed(ctx, title), type);
                assert.ok(true, `that doc ${type} ${title}`);
            }
        },
        {
            'The doc "$title" links to that doc as "$type"': (assert, ctx) => async function (title, type) {
                createLink(docNamed(ctx, title), ctx.get('currentDoc'), type);
                assert.ok(true, `${title} ${type} that doc`);
            }
        },
        {
            'Loading the doc links fails': (assert, ctx) => async function () {
                ctx.set('docLinksFail', true);
                server.get('/doclink', () => (ctx.get('docLinksFail') ? new Response(500, {}, { errors: [{ detail: 'boom' }] }) : server.schema.doclinks.all()));
                assert.ok(true, 'loading the doc links fails');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            'User opens Linked docs': (assert) => async function () {
                await click('[data-test-docs-links-toggle]');
                await panelLoaded();
                assert.ok(true, 'User opens Linked docs');
            }
        },
        {
            'User links that doc to "$title" as "$type"': (assert) => async function (title, type) {
                await openSelect('[data-field="docs-links-doc"]');
                await typeInSelectSearch(title);
                await waitFor('.ember-power-select-option:not(.ember-power-select-option--search-message):not(.ember-power-select-option--loading-message)', { timeout: 3000 });
                let option = [...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.trim().startsWith(title));
                assert.ok(option, `${title} is offered`);
                await click(option);
                await chooseOption('[data-field="docs-links-type"]', type);
                await click('[data-test-docs-links-add-button]');
                await panelLoaded();
            }
        },
        {
            'User removes the link to "$title"': (assert, ctx) => async function (title) {
                await click(`[data-test-docs-link-remove="${docNamed(ctx, title).id}"]`);
                await waitFor(REMOVE_MODAL);
                await click(`${REMOVE_MODAL} [data-btn="save"]`);
                await waitForModalClosed(REMOVE_MODAL);
                await panelLoaded();
                assert.ok(true, `link to ${title} removed`);
            }
        },
        {
            'Loading the doc links succeeds again': (assert, ctx) => async function () {
                ctx.set('docLinksFail', false);
                assert.ok(true, 'loading the doc links succeeds');
            }
        },
        {
            'User retries loading the linked docs': (assert) => async function () {
                await click(`${PANEL} [data-test-error-state-retry]`);
                await panelLoaded();
                assert.ok(true, 'User retries');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            'Linked docs is empty': (assert) => async function () {
                assert.dom(`${PANEL} [data-test-docs-links-empty]`).exists();
            }
        },
        {
            'The URL has the Linked docs open': (assert) => async function () {
                assert.ok(/[?&]links=1(&|$)/.test(currentURL()), `the URL ${currentURL()} has links=1`);
            }
        },
        {
            'The Linked docs button says "$text"': (assert) => async function (text) {
                assert.dom('[data-test-docs-links-toggle]').hasText(text);
            }
        },
        {
            'The "$group" linked docs are "$names"': (assert) => async function (group, names) {
                assert.deepEqual(titles(group), names.split(',').map((title) => title.trim()));
            }
        },
        {
            'The linked doc "$title" reads "$type" in the current project': (assert, ctx) => async function (title, type) {
                let row = ROW(docNamed(ctx, title));
                assert.dom(`${row} [data-test-docs-link-type-label]`).hasText(type);
                assert.dom(`${row} [data-test-docs-link-project]`).hasText(ctx.get('currentProject').name);
            }
        },
        {
            'The linked doc "$title" reads "$type" in "$project"': (assert, ctx) => async function (title, type, project) {
                let row = ROW(docNamed(ctx, title));
                assert.dom(`${row} [data-test-docs-link-type-label]`).hasText(type);
                assert.dom(`${row} [data-test-docs-link-project]`).hasText(project);
            }
        },
        {
            'The linked doc "$title" has no remove button': (assert, ctx) => async function (title) {
                assert.dom(ROW(docNamed(ctx, title))).exists();
                assert.dom(`${ROW(docNamed(ctx, title))} [data-test-docs-link-remove]`).doesNotExist();
            }
        },
        {
            'Linked docs has no add form': (assert) => async function () {
                assert.dom(`${PANEL} [data-test-docs-links-add]`).doesNotExist();
            }
        },
        {
            'Linked docs says "$message"': (assert) => async function (message) {
                assert.dom(`${PANEL} [data-test-docs-links-add-error]`).hasText(message);
            }
        },
        {
            'Linked docs shows the load error': (assert) => async function () {
                assert.dom(`${PANEL} [data-test-error-state]`).exists();
                assert.dom(`${PANEL} [data-test-error-state-retry]`).exists();
            }
        },
        {
            'Gaia has a "$type" link from that doc to "$title"': (assert, ctx) => async function (type, title) {
                let target = docNamed(ctx, title);
                let links = server.schema.doclinks.where((link) => String(link.sourceDocId) === String(ctx.get('currentDoc').id) && String(link.targetDocId) === String(target.id));
                assert.strictEqual(links.length, 1, 'one link');
                assert.strictEqual(links.models[0].type, type);
                assert.strictEqual(String(links.models[0].targetProjectId), String(target.projectId), 'the target project comes from the doc');
            }
        },
        {
            'Gaia has $count doc links?': (assert) => async function (count) {
                assert.strictEqual(server.schema.doclinks.all().length, Number(count));
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
