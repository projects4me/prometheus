import wideTestContainer from '../../../helpers/wide-test-container';
import { click, currentURL, settled, visit, waitFor, waitUntil } from '@ember/test-helpers';
import { typeInSelectSearch } from 'prometheus/tests/helpers/select';
import { waitForModalClosed } from '../common-steps/modal-steps';
import { Response } from 'miragejs';
import { emitDomainEvent } from '../../../helpers/hermes-fake';
import steps from '../steps';
import createDocHistory from '../../../../mirage/helpers/docversion-history';
import { SUGGESTIONS_HTML } from '../../../helpers/doc-suggestions';

/** A Gaia timestamp (UTC) the given minutes ago */
function minutesAgo(minutes) {
    return new Date(Date.now() - minutes * 60000).toISOString().slice(0, 19).replace('T', ' ');
}

/** A Gaia timestamp (UTC) of about a minute ago, clamped to the start of today (local), so it is "Today" at any time of day */
function recentToday() {
    let startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    let date = new Date(Math.max(Date.now() - 60000, startOfToday.getTime()));
    return date.toISOString().slice(0, 19).replace('T', ' ');
}

/** A Gaia timestamp (UTC) of yesterday at noon local time, so it is "Yesterday" at any time of day */
function yesterdayNoon() {
    let date = new Date();
    date.setDate(date.getDate() - 1);
    date.setHours(12, 0, 0, 0);
    return date.toISOString().slice(0, 19).replace('T', ' ');
}

const HISTORY = '[data-test-docs-history]';

const DIAGRAM_HTML = '<p>Flow</p><pre data-type="diagram" data-language="mermaid">graph TD\n  Alpha --> Beta</pre>';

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
            "A doc \"$title\" with Clio suggestions as its content": (assert, ctx) => async function (title) {
                createDoc(ctx, { title, html: SUGGESTIONS_HTML });
                assert.ok(true, 'the doc exists');
            }
        },
        {
            "A long doc \"$title\"": (assert, ctx) => async function (title) {
                let html = Array.from({ length: 120 }, (_, index) => `<p>Line ${index + 1} of the long doc.</p>`).join('') + '<p>The last line.</p>';
                createDoc(ctx, { title, html });
                assert.ok(true, 'the long doc exists');
            }
        },
        {
            "A doc \"$title\" with the content \"$html\" and no tags": (assert, ctx) => async function (title, html) {
                createDoc(ctx, { title, html });
                assert.ok(true, 'the doc exists');
            }
        },
        {
            "A second doc \"$title\" with the content \"$html\" and no tags": (assert, ctx) => async function (title, html) {
                createDoc(ctx, { title, html });
                assert.ok(true, 'the second doc exists');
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
            "The doc has versions from several days": (assert, ctx) => async function () {
                createDocHistory(server, String(ctx.get('currentDoc').id));
                assert.ok(true, 'the doc has a history');
            }
        },
        {
            "The doc has an auto version from a minute ago and a named version from a day ago": (assert, ctx) => async function () {
                let docId = String(ctx.get('currentDoc').id);
                server.create('docversion', { docId, kind: 'auto', createdUserName: 'Jane Writer', dateCreated: recentToday() });
                server.create('docversion', { docId, kind: 'named', name: 'Yesterday draft', createdUserName: 'Jane Writer', dateCreated: yesterdayNoon() });
                assert.ok(true, 'versions from today and yesterday');
            }
        },
        {
            "The doc has only auto-saved versions": (assert, ctx) => async function () {
                let docId = String(ctx.get('currentDoc').id);
                server.create('docversion', { docId, kind: 'auto', dateCreated: recentToday() });
                assert.ok(true, 'only auto versions');
            }
        },
        {
            "The versions request fails": (assert, ctx) => async function () {
                ctx.set('versionsFail', true);
                server.get('/docversion', (schema) => ctx.get('versionsFail')
                    ? new Response(500, {}, { errors: [{ status: '500', title: 'Internal Server Error' }] })
                    : schema.docversions.all());
                assert.ok(true, 'the versions request fails');
            }
        },
        {
            "The doc request is held": (assert, ctx) => async function () {
                handleDoc(() => new Promise(resolve => ctx.set('releaseDoc', () => resolve(null))));
                assert.ok(true, 'the doc request is held');
            }
        },
        {
            "The doc has a named version \"$name\" with the content \"$html\"": (assert, ctx) => async function (name, html) {
                let version = server.create('docversion', { docId: String(ctx.get('currentDoc').id), kind: 'named', name, html, createdUserName: 'Jane Writer', dateCreated: minutesAgo(26 * 60) });
                ctx.set('currentVersion', version);
                assert.ok(true, 'the doc has a named version');
            }
        },
        {
            "The doc has a version with a diagram": (assert, ctx) => async function () {
                ctx.set('currentVersion', server.create('docversion', { docId: String(ctx.get('currentDoc').id), kind: 'auto', html: DIAGRAM_HTML, dateCreated: minutesAgo(5) }));
                assert.ok(true, 'the doc has a version with a diagram');
            }
        },
        {
            "A doc \"$title\" with a diagram": (assert, ctx) => async function (title) {
                createDoc(ctx, { title, html: DIAGRAM_HTML });
                assert.ok(true, 'A doc with a diagram');
            }
        },
        {
            "The doc has a version with a script in its content": (assert, ctx) => async function () {
                let html = '<p>Safe text</p><script>window.__versionXss = true;</script><img src="x" onerror="window.__versionXss = true">';
                ctx.set('currentVersion', server.create('docversion', { docId: String(ctx.get('currentDoc').id), kind: 'auto', html, dateCreated: minutesAgo(5) }));
                assert.ok(true, 'the doc has a version with a script');
            }
        },
        {
            "The requests are recorded": (assert, ctx) => async function () {
                let urls = [];
                ctx.set('requestUrls', urls);
                server.pretender.handledRequest = (verb, path) => urls.push(path);
                assert.ok(true, 'the requests are recorded');
            }
        },
        {
            "The version request fails": (assert, ctx) => async function () {
                ctx.set('versionFails', true);
                server.get('/docversion/:id', (schema, request) => ctx.get('versionFails')
                    ? new Response(500, {}, { status: 'ERROR', messages: ['Failed'] })
                    : schema.docversions.find(request.params.id));
                assert.ok(true, 'the version request fails');
            }
        }
    ];
};

/**
 * Pushes a doc domain event of another user for the current project, as Gaia publishes it (the doc id is in meta)
 */
function pushDocEvent(owner, ctx, eventName, docId) {
    emitDomainEvent(owner, {
        eventName,
        projectId: ctx.get('currentProject').id,
        resourceType: 'doc',
        resourceId: docId,
        actorId: 'user_a',
        meta: { docId: String(docId) }
    });
}

export const when = function () {
    return [
        {
            "User expands the doc pane": (assert) => async function () {
                await click('[data-test-split-expand="doc"]');
                assert.ok(true, 'User expands the doc pane');
            }
        },
        {
            "User restores the doc pane": (assert) => async function () {
                await click('[data-test-split-restore="doc"]');
                assert.ok(true, 'User restores the doc pane');
            }
        },
        {
            "Another user creates the doc \"$title\"": (assert, ctx) => async function (title) {
                let doc = server.create('doc', { projectId: ctx.get('currentProject').id, title, modifiedUserName: 'Jane Writer', dateModified: '2030-01-01 10:00:00' });
                pushDocEvent(this.owner, ctx, 'doc.created', doc.id);
                await settled();
                assert.ok(true, `doc ${title} created by another user`);
            }
        },
        {
            "Another user renames the open doc to \"$title\"": (assert, ctx) => async function (title) {
                let doc = ctx.get('currentDoc');
                doc.update({ title });
                pushDocEvent(this.owner, ctx, 'doc.updated', doc.id);
                await settled();
                assert.ok(true, `open doc renamed to ${title}`);
            }
        },
        {
            "Another user deletes the open doc": (assert, ctx) => async function () {
                let doc = ctx.get('currentDoc');
                let id = doc.id;
                doc.destroy();
                pushDocEvent(this.owner, ctx, 'doc.deleted', id);
                await settled();
                assert.ok(true, 'open doc deleted by another user');
            }
        },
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
            "User opens History": (assert) => async function () {
                await click('[data-test-docs-history-toggle]');
                assert.ok(true, 'User opens History');
            }
        },
        {
            "User closes History": (assert) => async function () {
                await click('[data-test-docs-history-toggle]');
                assert.ok(true, 'User closes History');
            }
        },
        {
            "User opens that doc with History open": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}?history=1`);
                assert.ok(true, 'User opens that doc with History open');
            }
        },
        {
            "User filters the versions by $filter": (assert) => async function (filter) {
                await click(`[data-test-docs-versions-filter-button="${filter.toLowerCase()}"]`);
                assert.ok(true, `User filters by ${filter}`);
            }
        },
        {
            "The versions request succeeds again": (assert, ctx) => async function () {
                ctx.set('versionsFail', false);
                assert.ok(true, 'the versions request succeeds');
            }
        },
        {
            "User retries loading the versions": (assert) => async function () {
                await click('[data-test-docs-versions-retry]');
                assert.ok(true, 'User retries loading the versions');
            }
        },
        {
            "User opens the doc titled \"$title\"": (assert, ctx) => async function (title) {
                wideTestContainer();
                let doc = server.schema.docs.findBy({ title });
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${doc.id}`);
                assert.ok(true, 'User opens the doc');
            }
        },
        {
            "A doc \"$title\" linking to the doc \"$other\"": (assert, ctx) => async function (title, other) {
                let target = server.schema.docs.findBy({ title: other });
                let href = `/app/project/${ctx.get('currentProject').shortCode}/docs/${target.id}`;
                createDoc(ctx, { title, html: `<p>See <a href="${href}">${other}</a>.</p>` });
                assert.ok(true, 'A doc linking to another doc is created');
            }
        },
        {
            "User clicks the link in the doc body": (assert) => async function () {
                await click('[data-test-docs-body] a');
                assert.ok(true, 'User clicked the link');
            }
        },
        {
            "User remembers the docs list element": (assert, ctx) => async function () {
                ctx.set('docsListElement', document.querySelector('[data-test-docs-pages]'));
                assert.ok(ctx.get('docsListElement'), 'the list is rendered');
            }
        },
        {
            "User clicks the doc \"$title\" in the list": (assert) => async function (title) {
                let item = [...document.querySelectorAll('[data-test-docs-item]')].find((el) => el.textContent.includes(title));
                await click(item);
                assert.ok(true, 'User clicked the doc');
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
        },
        {
            "User selects the version \"$name\"": (assert) => async function (name) {
                let entry = [...document.querySelectorAll('[data-test-docs-version]')].find((el) => el.textContent.includes(name));
                assert.ok(entry, `${name} is listed`);
                await click(entry);
            }
        },
        {
            "User opens that doc with that version selected": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}?history=1&version=${ctx.get('currentVersion').id}`);
                assert.ok(true, 'User opens that doc with the version selected');
            }
        },
        {
            "User opens that doc with the version \"$id\" selected": (assert, ctx) => async function (id) {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}?history=1&version=${id}`);
                assert.ok(true, 'User opens that doc with a version selected');
            }
        },
        {
            "User goes back to the current content": (assert) => async function () {
                await click('[data-test-docs-version-back]');
                assert.ok(true, 'User goes back to the current content');
            }
        },
        {
            "The version request succeeds again": (assert, ctx) => async function () {
                ctx.set('versionFails', false);
                assert.ok(true, 'the version request succeeds');
            }
        },
        {
            "The doc has a second named version \"$name\" with the content \"$html\"": (assert, ctx) => async function (name, html) {
                let version = server.create('docversion', { docId: String(ctx.get('currentDoc').id), kind: 'named', name, html, createdUserName: 'Jane Writer', dateCreated: minutesAgo(50 * 60) });
                ctx.set('secondVersion', version);
                assert.ok(true, 'the doc has a second named version');
            }
        },
        {
            "User opens that doc comparing the versions": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}?history=1&version=${ctx.get('currentVersion').id}&compare=${ctx.get('secondVersion').id}`);
                assert.ok(true, 'User opens that doc comparing two versions');
            }
        },
        {
            "User opens that doc comparing the version with the current content": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(`/app/project/${ctx.get('currentProject').shortCode}/docs/${ctx.get('currentDoc').id}?history=1&version=${ctx.get('currentVersion').id}&compare=current`);
                assert.ok(true, 'User opens that doc comparing with the current content');
            }
        },
        {
            "User starts comparing the version": (assert) => async function () {
                await click('[data-test-docs-version-compare]');
                assert.ok(true, 'User starts comparing the version');
            }
        },
        {
            "User closes the comparison": (assert) => async function () {
                await click('[data-test-docs-compare-close]');
                assert.ok(true, 'User closes the comparison');
            }
        },
        {
            "User swaps the base to the version \"$name\"": (assert) => async function (name) {
                await click('[data-field="docs-compare-base"] .ember-power-select-trigger');
                let option = [...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.includes(name));
                assert.ok(option, `${name} is offered`);
                await click(option);
            }
        },
        {
            "User retries the comparison": (assert) => async function () {
                await click('[data-test-docs-compare-retry]');
                assert.ok(true, 'User retries the comparison');
            }
        },
        {
            "User retries loading the version": (assert) => async function () {
                await click('[data-test-docs-version-retry]');
                assert.ok(true, 'User retries loading the version');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The doc pane's head shows \"$title\"": (assert) => async function (title) {
                assert.dom('[data-test-split-head="doc"] [data-test-split-title]').hasText(title);
            }
        },
        {
            "The paper has no head of its own and one expand": (assert) => async function () {
                assert.dom('[data-test-split-head="paper"]').doesNotExist('the paper pane is headless');
                assert.dom('[data-test-split-pane="doc"] [data-test-split-head]').exists({ count: 1 }, 'one head above the paper');
                assert.dom('[data-test-split-pane="doc"] [data-test-split-expand]').exists({ count: 1 }, 'no second expand');
                assert.dom('[data-test-split-expand="doc"]').exists();
                assert.dom('[data-test-docs-toolbar]').exists('the toolbar stays');
            }
        },
        {
            "The doc pane is expanded": (assert) => async function () {
                assert.dom('[data-test-split-pane="doc"]').hasClass('is-expanded');
                assert.dom('[data-test-split-pane="tree"]').hasClass('is-collapsed');
                assert.dom('[data-test-split-restore="doc"]').exists();
            }
        },
        {
            "The doc pane is not expanded": (assert) => async function () {
                assert.dom('[data-test-split-pane="doc"]').doesNotHaveClass('is-expanded');
                assert.dom('[data-test-split-pane="tree"]').doesNotHaveClass('is-collapsed');
                assert.dom('[data-test-split-expand="doc"]').exists();
            }
        },
        {
            "The doc body draws the diagram": (assert) => async function () {
                await waitFor('[data-test-docs-body] [data-test-docs-diagram-preview] svg');
                assert.dom('[data-test-docs-body] [data-test-docs-diagram-preview] svg').exists();
                assert.dom('[data-test-docs-body] [data-test-docs-diagram-toggle]').doesNotExist();
            }
        },
        {
            "The version body draws the diagram": (assert) => async function () {
                await waitFor('[data-test-docs-version-body] [data-test-docs-diagram-preview] svg');
                assert.dom('[data-test-docs-version-body] [data-test-docs-diagram-preview] svg').exists();
            }
        },
        {
            "The doc scrolls to its last line in the paper pane": (assert) => async function () {
                let body = document.querySelector('[data-test-split-body="paper"]');
                let outer = document.querySelector('[data-test-split-body="doc"]');
                let info = (el) => `${el.scrollHeight}/${el.clientHeight}`;
                assert.ok(body.scrollHeight > body.clientHeight + 1, `the paper pane has more content than room (paper ${info(body)}, doc pane ${info(outer)})`);
                body.scrollTop = body.scrollHeight;
                assert.ok(body.scrollTop > 0, 'the paper pane scrolled');
                let last = document.querySelector('[data-test-docs-body] p:last-child').getBoundingClientRect();
                let room = body.getBoundingClientRect();
                assert.ok(last.bottom <= room.bottom + 1, `the last line shows inside the pane (${last.bottom} <= ${room.bottom})`);
                assert.ok(outer.scrollHeight <= outer.clientHeight + 1, `the doc pane itself does not scroll (${info(outer)})`);
            }
        },
        {
            "The Pages list has a doc \"$title\"": (assert) => async function (title) {
                let titles = [...document.querySelectorAll('[data-test-docs-item-title]')].map((el) => el.textContent.trim());
                assert.ok(titles.includes(title), `the list has ${title}`);
            }
        },
        {
            "The Pages list has no doc \"$title\"": (assert) => async function (title) {
                let titles = [...document.querySelectorAll('[data-test-docs-item-title]')].map((el) => el.textContent.trim());
                assert.notOk(titles.includes(title), `the list has no ${title}`);
            }
        },
        {
            "The doc page says the doc was deleted with a link back to Docs": (assert) => async function () {
                assert.dom('[data-test-docs-deleted]').includesText('This doc was deleted');
                assert.dom('[data-test-docs-deleted-back]').exists();
                assert.dom('[data-test-docs-page-actions]').doesNotExist();
                assert.dom('[data-test-docs-tags-add]').doesNotExist();
            }
        },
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
            "The docs list is the same element as before": (assert, ctx) => async function () {
                assert.strictEqual(document.querySelector('[data-test-docs-pages]'), ctx.get('docsListElement'), 'the list was not re-rendered');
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
            "History is open with $count versions": (assert) => async function (count) {
                assert.dom(HISTORY).exists();
                assert.dom('[data-test-docs-history-toggle]').hasAttribute('aria-pressed', 'true');
                assert.dom('[data-test-docs-version]').exists({ count: parseInt(count, 10) });
                assert.dom(`${HISTORY} [data-test-split-count]`).hasText(String(count));
            }
        },
        {
            "History is closed": (assert) => async function () {
                assert.dom(HISTORY).doesNotExist();
                assert.dom('[data-test-docs-history-toggle]').hasAttribute('aria-pressed', 'false');
            }
        },
        {
            "The URL has history open": (assert) => async function () {
                assert.ok(/[?&]history=1/.test(currentURL()), `the URL ${currentURL()} has history=1`);
            }
        },
        {
            "The URL has no history": (assert) => async function () {
                assert.notOk(/history=/.test(currentURL()), `the URL ${currentURL()} has no history`);
            }
        },
        {
            "The URL has the filter named": (assert) => async function () {
                assert.ok(/versions=named/.test(currentURL()), `the URL ${currentURL()} has versions=named`);
            }
        },
        {
            "The versions are grouped as \"$labels\"": (assert) => async function (labels) {
                let shown = [...document.querySelectorAll('[data-test-docs-versions-day-label]')].map((el) => el.textContent.trim());
                assert.deepEqual(shown.slice(0, labels.split(', ').length), labels.split(', '), 'the first day labels');
            }
        },
        {
            "There are $count day groups": (assert) => async function (count) {
                assert.dom('[data-test-docs-versions-day]').exists({ count: parseInt(count, 10) });
            }
        },
        {
            "The versions show the titles \"$titles\"": (assert) => async function (titles) {
                let shown = [...document.querySelectorAll('[data-test-docs-version-title]')].map((el) => el.textContent.trim());
                assert.deepEqual(shown, titles.split(', '), 'the version titles, newest first');
            }
        },
        {
            "The named version \"$name\" stands out": (assert) => async function (name) {
                let entry = [...document.querySelectorAll('[data-test-docs-version-kind="named"]')].find((el) => el.textContent.includes(name));
                assert.ok(entry, `${name} is listed`);
                assert.ok(entry.classList.contains('app-ui-version-list__entry--named'), 'it is marked as named');
                assert.ok(entry.querySelector('.app-ui-version-list__icon'), 'it has the bookmark icon');
            }
        },
        {
            "The versions show the author \"$name\"": (assert) => async function (name) {
                assert.dom('[data-test-docs-version-meta]').includesText(name);
            }
        },
        {
            "The versions show the empty message": (assert) => async function () {
                assert.dom('[data-test-docs-versions-empty]').hasText('No versions yet. A version is saved after a few minutes without changes.');
            }
        },
        {
            "The versions show the no named versions message": (assert) => async function () {
                assert.dom('[data-test-docs-versions-no-named]').hasText('No named versions');
            }
        },
        {
            "The versions show the error with Retry": (assert) => async function () {
                assert.dom('[data-test-docs-versions-error]').exists();
                assert.dom('[data-test-docs-versions-retry]').exists();
            }
        },
        {
            "The doc page has no History button": (assert) => async function () {
                assert.dom('[data-test-docs-toolbar]').exists();
                assert.dom('[data-test-docs-history-toggle]').doesNotExist();
            }
        },
        {
            "The doc page shows the skeleton": (assert) => async function () {
                assert.dom('[data-test-skeleton-wiki-article]').exists();
            }
        },
        {
            "The version \"$name\" is shown read-only with the content \"$text\"": (assert) => async function (name, text) {
                assert.dom('[data-test-docs-version-banner-title]').hasText(name);
                assert.dom('[data-test-docs-version-body]').includesText(text);
                assert.dom('[data-test-docs-version-body] [contenteditable]').doesNotExist();
                assert.dom('[data-test-docs-paper]').doesNotExist();
            }
        },
        {
            "The banner shows the author \"$name\"": (assert) => async function (name) {
                assert.dom('[data-test-docs-version-banner-meta]').includesText(name);
                assert.dom('[data-test-docs-version-back]').exists();
            }
        },
        {
            "The version shows no script": (assert) => async function () {
                assert.dom('[data-test-docs-version-body]').includesText('Safe text');
                assert.dom('[data-test-docs-version-body] script').doesNotExist();
                assert.dom('[data-test-docs-version-body] img[onerror]').doesNotExist();
                assert.notOk(window.__versionXss, 'nothing ran');
            }
        },
        {
            "The comparison counts $added added, $removed removed and $changed changed": (assert) => async function (added, removed, changed) {
                assert.dom('[data-test-docs-compare-paper]').exists();
                assert.dom('[data-test-docs-diff-block="added"]').exists({ count: parseInt(added, 10) });
                assert.dom('[data-test-docs-diff-block="removed"]').exists({ count: parseInt(removed, 10) });
                assert.dom('[data-test-docs-diff-block="changed"]').exists({ count: parseInt(changed, 10) });
            }
        },
        {
            "The comparison notes that the current content is the last saved content": (assert) => async function () {
                assert.dom('[data-test-docs-compare-note]').hasText('The last saved content.');
            }
        },
        {
            "The comparison shows no differences": (assert) => async function () {
                assert.dom('[data-test-docs-diff-none]').hasText('No differences');
            }
        },
        {
            "The comparison shows the error with Retry": (assert) => async function () {
                assert.dom('[data-test-docs-compare-error]').exists();
                assert.dom('[data-test-docs-compare-retry]').exists();
            }
        },
        {
            "The base picker does not offer \"$name\"": (assert) => async function (name) {
                await click('[data-field="docs-compare-base"] .ember-power-select-trigger');
                let offered = [...document.querySelectorAll('.ember-power-select-option')].map((el) => el.textContent);
                assert.notOk(offered.some((text) => text.includes(name)), `${name} is not offered on the base side`);
                await click('[data-field="docs-compare-base"] .ember-power-select-trigger');
            }
        },
        {
            "The URL compares with the current content": (assert) => async function () {
                assert.ok(/[?&]compare=current(&|$)/.test(currentURL()), `the URL ${currentURL()} compares with current`);
            }
        },
        {
            "The URL has the second version as the base": (assert, ctx) => async function () {
                assert.ok(new RegExp(`[?&]version=${ctx.get('secondVersion').id}(&|$)`).test(currentURL()), `the URL ${currentURL()} has the second version`);
            }
        },
        {
            "The URL has the version": (assert, ctx) => async function () {
                assert.ok(new RegExp(`[?&]version=${ctx.get('currentVersion').id}(&|$)`).test(currentURL()), `the URL ${currentURL()} has the version`);
            }
        },
        {
            "The URL has no version": (assert) => async function () {
                assert.notOk(/[?&]version=/.test(currentURL()), `the URL ${currentURL()} has no version`);
            }
        },
        {
            "The current content is shown": (assert) => async function () {
                assert.dom('[data-test-docs-paper]').exists();
                assert.dom('[data-test-docs-version-preview]').doesNotExist();
            }
        },
        {
            "The version shows the not found message with Back to current": (assert) => async function () {
                assert.dom('[data-test-docs-version-notfound]').exists();
                assert.dom('[data-test-docs-version-back]').exists();
            }
        },
        {
            "The version shows the error with Retry": (assert) => async function () {
                assert.dom('[data-test-docs-version-error]').exists();
                assert.dom('[data-test-docs-version-retry]').exists();
            }
        },
        {
            "The version was loaded by id and the list never by html": (assert, ctx) => async function () {
                let urls = ctx.get('requestUrls') ?? [];
                assert.ok(urls.some((url) => new RegExp(`/docversion/${ctx.get('currentVersion').id}(\\?|$)`).test(url)), 'a get by id loaded the version');
                assert.ok(urls.filter((url) => /\/docversion\?/.test(url)).every((url) => !/html/i.test(url)), 'the list request does not ask for html');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
