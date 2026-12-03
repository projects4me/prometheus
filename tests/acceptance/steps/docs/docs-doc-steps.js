import wideTestContainer from '../../../helpers/wide-test-container';
import { click, settled, visit, waitFor, waitUntil } from '@ember/test-helpers';
import { typeInSelectSearch } from 'prometheus/tests/helpers/select';
import { waitForModalClosed } from '../common-steps/modal-steps';
import { Response } from 'miragejs';
import steps from '../steps';

/**
 * Creates a doc of the current project, with its content and tags when given
 */
function createDoc(ctx, { title, locked = false, html = null, tag = null }) {
    let project = ctx.get('currentProject');
    let doc = server.create('doc', { projectId: project.id, title, locked, modifiedUserName: 'Jane Writer' });
    ctx.set('currentDoc', doc);
    if (html !== null) {
        server.create('doccontent', { docId: String(doc.id), projectId: project.id, html });
    }
    if (tag) {
        let record = server.create('tag', { tag, projectId: project.id });
        server.create('tagged', { relatedTo: 'doc', relatedId: String(doc.id), tagId: String(record.id), projectId: project.id, tag: record });
    }
}

/**
 * Replaces the /doc/:id handler with one that runs the given hook first
 */
function handleDoc(before) {
    server.get('/doc/:id', async (schema, request) => {
        let early = await before();
        return early ?? schema.docs.find(request.params.id);
    });
}

const TAGS_MODAL = '[data-test-tags-edit-modal]';

export const given = function () {
    return [
        {
            "A locked doc \"$title\" with the content \"$html\" and the tag \"$tag\"": (assert, ctx) => async function (title, html, tag) {
                createDoc(ctx, { title, locked: true, html, tag });
                assert.ok(true, 'the doc exists');
            }
        },
        {
            "A doc \"$title\" with the content \"$html\" and the tag \"$tag\"": (assert, ctx) => async function (title, html, tag) {
                createDoc(ctx, { title, html, tag });
                assert.ok(true, 'the doc exists');
            }
        },
        {
            "A doc \"$title\" with the content \"$html\" and no tags": (assert, ctx) => async function (title, html) {
                createDoc(ctx, { title, html });
                assert.ok(true, 'the doc exists');
            }
        },
        {
            "A doc \"$title\" without content": (assert, ctx) => async function (title) {
                createDoc(ctx, { title });
                assert.ok(true, 'the doc exists');
            }
        },
        {
            "The doc request fails": (assert, ctx) => async function () {
                ctx.set('docFails', true);
                handleDoc(async () => ctx.get('docFails')
                    ? new Response(500, {}, { errors: [{ status: '500', title: 'Internal Server Error' }] })
                    : null);
                assert.ok(true, 'the doc request fails');
            }
        },
        {
            "The doc request is held": (assert, ctx) => async function () {
                handleDoc(() => new Promise(resolve => ctx.set('releaseDoc', () => resolve(null))));
                assert.ok(true, 'the doc request is held');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User adds the tag \"$name\" to the doc": (assert) => async function (name) {
                await click('[data-test-docs-tags-add]');
                await waitFor(TAGS_MODAL);
                await typeInSelectSearch(name);
                await settled();
                await waitFor('.ember-power-select-option:not(.ember-power-select-option--search-message):not(.ember-power-select-option--loading-message)', { timeout: 3000 });
                await click(document.querySelector('.ember-power-select-option'));
                await click(`${TAGS_MODAL} [data-btn="save"]`);
                await waitForModalClosed(TAGS_MODAL);
                assert.ok(true, `tag ${name} added`);
            }
        },
        {
            "User removes the tag \"$name\" from the doc": (assert) => async function (name) {
                await click('[data-test-docs-tags-add]');
                await waitFor(`${TAGS_MODAL} [data-test-tag-chip]`);
                let chip = [...document.querySelectorAll(`${TAGS_MODAL} [data-test-tag-chip]`)].find((el) => el.textContent.trim().startsWith(name));
                assert.ok(chip, `tag ${name} is in the modal`);
                await click(chip.querySelector('[data-app-ui-tag-remove]'));
                await click(`${TAGS_MODAL} [data-btn="save"]`);
                await waitForModalClosed(TAGS_MODAL);
                assert.ok(true, `tag ${name} removed`);
            }
        },
        {
            "User opens that doc": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}`);
                assert.ok(true, 'User opens that doc');
            }
        },
        {
            "User opens that doc without waiting": (assert, ctx) => async function () {
                wideTestContainer();
                visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}`);
                await waitFor('[data-test-skeleton-wiki-article]');
                assert.ok(true, 'User opens that doc without waiting');
            }
        },
        {
            "User opens the doc \"$id\"": (assert, ctx) => async function (id) {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${id}`);
                assert.ok(true, `User opens the doc ${id}`);
            }
        },
        {
            "The doc request succeeds again": (assert, ctx) => async function () {
                ctx.set('docFails', false);
                assert.ok(true, 'the doc request succeeds');
            }
        },
        {
            "The doc request is released": (assert, ctx) => async function () {
                await waitUntil(() => typeof ctx.get('releaseDoc') === 'function');
                ctx.get('releaseDoc')();
                await settled();
                assert.ok(true, 'the doc request is released');
            }
        },
        {
            "User retries loading the doc": (assert) => async function () {
                await click('[data-test-docs-doc-retry]');
                assert.ok(true, 'User retries loading the doc');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The doc page shows no tag \"$name\"": (assert) => async function (name) {
                assert.dom('[data-test-docs-tag]').doesNotExist(`no tag ${name}`);
            }
        },
        {
            "The doc page has no add tags button": (assert) => async function () {
                assert.dom('[data-test-docs-tags-add]').doesNotExist();
            }
        },
        {
            "The docs project has $count tag named \"$name\"": (assert) => async function (count, name) {
                let found = server.schema.tags.all().models.filter((tag) => tag.tag.toLowerCase() === name.toLowerCase());
                assert.equal(found.length, parseInt(count, 10), `${count} tag named ${name}`);
            }
        },
        {
            "The doc page shows the title \"$title\"": (assert) => async function (title) {
                assert.dom('[data-test-docs-title]').hasText(title);
                assert.dom('[data-test-docs-byline]').includesText('Jane Writer');
                assert.dom('[data-test-docs-byline]').includesText('edited');
            }
        },
        {
            "The doc page shows the content \"$text\"": (assert) => async function (text) {
                assert.dom('[data-test-docs-body]').includesText(text);
            }
        },
        {
            "The doc page has no script in the body": (assert) => async function () {
                assert.dom('[data-test-docs-body] script').doesNotExist();
                assert.notOk(window.docsHacked, 'the script did not run');
            }
        },
        {
            "The doc page shows the tag \"$tag\"": (assert) => async function (tag) {
                assert.dom('[data-test-docs-tag]').hasText(tag);
            }
        },
        {
            "The doc page shows the lock as locked": (assert) => async function () {
                assert.dom('[data-test-docs-lock="locked"]').exists();
            }
        },
        {
            "The doc is highlighted in the list": (assert, ctx) => async function () {
                assert.dom(`[data-test-docs-item="${ctx.get('currentDoc').id}"]`).hasClass('docs-pages__item--current');
            }
        },
        {
            "The doc page says it has no content yet": (assert) => async function () {
                assert.dom('[data-test-docs-no-content]').hasText('This doc has no content yet.');
                assert.dom('[data-test-docs-body]').doesNotExist();
            }
        },
        {
            "The doc page says the doc was not found with a link back to Docs": (assert) => async function () {
                assert.dom('[data-test-docs-notfound]').includesText("This doc doesn't exist or was deleted");
                assert.dom('[data-test-docs-back]').exists();
            }
        },
        {
            "The doc page shows the error": (assert) => async function () {
                assert.dom('[data-test-docs-doc-error]').exists();
                assert.dom('[data-test-docs-doc-retry]').exists();
            }
        },
        {
            "The doc page shows the skeleton": (assert) => async function () {
                assert.dom('[data-test-skeleton-wiki-article]').exists();
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
