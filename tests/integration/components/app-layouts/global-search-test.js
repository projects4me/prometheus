/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled } from '@ember/test-helpers';
import Service from '@ember/service';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../stub-services/current-user-stub';
import AclStub from '../../stub-services/acl-stub';
import { openSelect, typeInSelectSearch, noMatchesSelector } from 'prometheus/tests/helpers/select';
import { Response } from 'miragejs';

module('Integration | Component | global-search', function (hooks) {
    setupRenderingTest(hooks);
    setupMirage(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.owner.register('service:current-user', CurrentUserStub);
    });

    function serveSearch(server, { semantic = 'ok', snippet = null } = {}) {
        const searches = [];
        const project = server.create('project', { shortCode: 'aprom' });
        server.create('issue', { id: '1', subject: 'alpha one', issueNumber: 1, projectId: project.id });
        server.create('issue', { id: '2', subject: 'beta two', issueNumber: 2, projectId: project.id });
        server.get('/search', (schema, request) => {
            searches.push(request.queryParams);
            return {
                data: ['2', '1'].map((id) => ({
                    type: 'searchresult',
                    id: `issue:${id}`,
                    attributes: { module: 'issue', recordId: id, title: null, snippet, score: 1, matchedBy: ['fts'], pinned: false }
                })),
                meta: { query: request.queryParams.q, types: ['issue'], semantic }
            };
        });
        return searches;
    }

    test('typing twice within the debounce sends one search request for the second query', async function (assert) {
        const searches = serveSearch(this.server);

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        const first = typeInSelectSearch('alp');
        const second = typeInSelectSearch('beta');
        await Promise.all([first, second]);
        await settled();

        assert.strictEqual(searches.length, 1, 'exactly one search request');
        assert.deepEqual({ ...searches[0] }, { types: 'issue', q: 'beta', limit: '10' }, 'the request is for the second query');
    });

    test('a one-character query sends no search request', async function (assert) {
        const searches = serveSearch(this.server);

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('a');
        await settled();

        assert.strictEqual(searches.length, 0, 'Gaia refuses queries under 2 characters');
    });

    test('settled() waits for a slow search response', async function (assert) {
        serveSearch(this.server);
        this.server.timing = 200;

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('beta');
        await settled();

        assert.dom('[data-test-global-search-option]').exists({ count: 2 }, 'the results are there once settled');
    });

    test('options follow the search ranking and show the snippet matches as text', async function (assert) {
        serveSearch(this.server, { snippet: '&lt;b&gt;the <mark>beta</mark> page&lt;/b&gt;' });

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('beta');
        await settled();

        const options = [...document.querySelectorAll('[data-test-global-search-option]')];
        assert.deepEqual(options.map((o) => o.dataset.testGlobalSearchOption), ['2', '1'], 'ranked as the search answered');
        const snippet = document.querySelector('[data-test-global-search-snippet]');
        assert.strictEqual(snippet.textContent.trim(), 'the beta page', 'record tags are dropped');
        assert.strictEqual(snippet.querySelector('mark').textContent, 'beta', 'the match is marked');
        assert.dom('[data-test-global-search-snippet] b').doesNotExist('record HTML is never rendered');
        assert.dom('.global-search-dropdown [data-test-global-search-snippet]').exists('the options sit in the scoped dropdown');
        assert.dom('[data-test-global-search-note]').doesNotExist('no note while semantic matching works');
    });

    test('says when matching by meaning is unavailable', async function (assert) {
        serveSearch(this.server, { semantic: 'unavailable' });

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('beta');
        await settled();

        assert.dom('[data-test-global-search-note]').hasText('Matching by meaning is unavailable; showing word matches only.');
        assert.dom('.global-search-dropdown [data-test-global-search-note]').exists('the note sits in the scoped dropdown');
    });

    test('a failed search says so instead of no results', async function (assert) {
        this.server.get('/search', () => new Response(500, {}, { error: 'down' }));

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('beta');
        await settled();

        assert.dom(noMatchesSelector()).hasText('Search failed. Try again.');
    });

    test('settled() waits for a slow failed search', async function (assert) {
        this.server.get('/search', () => new Response(500, {}, { error: 'down' }));
        this.server.timing = 200;

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('beta');
        await settled();

        assert.dom(noMatchesSelector()).hasText('Search failed. Try again.');
    });

    test('selecting a result opens the issue and calls @onSelect', async function (assert) {
        serveSearch(this.server);
        const visits = [];
        this.owner.register('service:router', class extends Service {
            transitionTo(...args) { visits.push(args); }
        });
        const selected = [];
        this.onSelect = (item) => selected.push(item.number);

        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch @onSelect={{this.onSelect}} /></div>`);
        await openSelect('.global-search-host');
        await typeInSelectSearch('beta');
        await settled();
        await click('[data-test-global-search-option="2"]');

        assert.deepEqual(visits.map((v) => v[0]), ['app.project', 'app.project.issue.page'], 'navigates to the project then the issue');
        assert.strictEqual(String(visits[1][1]), '2', 'opens the selected issue number');
        assert.deepEqual(selected.map(String), ['2'], '@onSelect is called after navigation');
    });

    test('@autofocus focuses the field on insert, and it is not focused otherwise', async function (assert) {
        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch @autofocus={{true}} /></div>`);
        assert.dom('.global-search-host .ember-power-select-trigger').isFocused('focused with @autofocus');
    });

    test('without @autofocus the field is not focused', async function (assert) {
        await render(hbs`<div class="global-search-host"><AppLayouts::GlobalSearch /></div>`);
        assert.dom('.global-search-host .ember-power-select-trigger').isNotFocused('not focused');
    });
});
