import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, find, fillIn, triggerKeyEvent, focus, blur, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';
import { issueQuerySchema } from '../../../helpers/query-schema';
import { parse } from 'prometheus/utils/query/parse';

const INPUT = '[data-ez-search-bar] input';

module('Integration | Component | ez-search/search-bar', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(async function () {
        this.owner.register('service:acl', AclStub);
        this.schema = issueQuerySchema();
        this.changes = [];
        this.runs = 0;
        this.tree = null;
        this.onChange = (tree) => {
            this.changes.push(tree);
            this.set('tree', tree);
        };
        this.onRun = () => (this.runs += 1);
        await render(hbs`<EzSearch::SearchBar @tree={{this.tree}} @schema={{this.schema}} @placeholder="Search" @onChange={{this.onChange}} @onRun={{this.onRun}} />`);
    });

    test('Enter with the menu closed parses and shows the exact format without running', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, 'prio = hi status != done ');
        await triggerKeyEvent(INPUT, 'keydown', 'Escape');
        await triggerKeyEvent(INPUT, 'keydown', 'Enter');

        assert.strictEqual(this.changes.length, 1);
        assert.strictEqual(this.runs, 0);
        assert.dom(INPUT).hasValue('((Issue.priority : High) AND (Issue.status !: done))');
    });

    test('Ctrl+Enter and Cmd+Enter parse and run, even with the menu open', async function (assert) {
        for (let [index, modifier] of [{ ctrlKey: true }, { metaKey: true }].entries()) {
            await focus(INPUT);
            await fillIn(INPUT, 'prio');
            assert.dom('[data-ez-menu]').exists();
            await triggerKeyEvent(INPUT, 'keydown', 'Enter', modifier);

            assert.strictEqual(this.runs, index + 1);
            await blur(INPUT);
        }
    });

    test('Enter with the menu open accepts the highlighted suggestion', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, 'prio');
        await triggerKeyEvent(INPUT, 'keydown', 'Enter');

        assert.dom(INPUT).hasValue('priority ');
        assert.strictEqual(this.runs, 0);
    });

    test('typing a field opens the menu and Tab inserts it', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, 'prio');
        assert.dom('[data-ez-menu]').exists();
        assert.dom('[data-ez-menu] li.is-active').includesText('Priority');

        await triggerKeyEvent(INPUT, 'keydown', 'Tab');
        assert.dom(INPUT).hasValue('priority ');
    });

    test('the menu is readable: token text, hover-surface active row', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, '');
        await triggerKeyEvent(INPUT, 'keydown', 'ArrowDown');

        const active = find('[data-ez-menu] li.is-active > a');
        const normal = find('[data-ez-menu] li:not(.is-active):not(.ez-search-bar__group):not(.ez-search-bar__hint) > a');
        assert.ok(active && normal, 'active and normal rows exist');

        const activeStyle = getComputedStyle(active);
        assert.notEqual(activeStyle.backgroundColor, getComputedStyle(normal).backgroundColor, 'active row is highlighted');
        assert.strictEqual(activeStyle.color, getComputedStyle(normal).color, 'active row keeps the text token');
        assert.strictEqual(getComputedStyle(normal).color, 'rgb(24, 24, 27)', 'normal rows use the text token (#18181b)');
        assert.strictEqual(getComputedStyle(find('[data-ez-menu]')).opacity, '1', 'the menu is not faded');
    });

    test('a wrapped two-line row is fully inside the highlighted link', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, '');
        const menu = find('[data-ez-menu]');
        menu.style.width = '240px';
        menu.style.minWidth = '0';
        const detail = find('[data-ez-menu] li:not(.ez-search-bar__group):not(.ez-search-bar__hint) .ez-search-bar__item-detail');
        assert.ok(detail, 'a row with a detail exists');
        detail.textContent = 'issuemilestone.name.with.a.very.long.field.identifier.that.cannot.fit';
        const row = detail.closest('li');
        row.classList.add('is-active');

        const link = row.querySelector('a').getBoundingClientRect();
        const box = detail.getBoundingClientRect();
        assert.ok(box.top >= link.top - 0.5 && box.bottom <= link.bottom + 0.5, 'detail is vertically inside the row link');
        assert.ok(box.left >= link.left - 0.5 && box.right <= link.right + 0.5, 'detail is horizontally inside the row link');
    });

    test('arrow keys move and Esc closes the menu', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, '');
        await triggerKeyEvent(INPUT, 'keydown', 'ArrowDown');
        assert.dom('[data-ez-menu] li.is-active').includesText('Priority');
        await triggerKeyEvent(INPUT, 'keydown', 'ArrowUp');
        assert.dom('[data-ez-menu] li.is-active').includesText('Subject');
        await triggerKeyEvent(INPUT, 'keydown', 'Escape');
        assert.dom('[data-ez-menu]').doesNotExist();
    });

    test('errors are shown and nothing is reported', async function (assert) {
        for (let text of ['status:zzz', 'status:new or type:bug milestone:v1']) {
            await focus(INPUT);
            await fillIn(INPUT, text);
            await triggerKeyEvent(INPUT, 'keydown', 'Escape');
            await triggerKeyEvent(INPUT, 'keydown', 'Enter');
            assert.dom('[data-ez-error]').exists();
            assert.dom(INPUT).hasValue(text);
        }

        assert.strictEqual(this.changes.length, 0);
        assert.strictEqual(this.runs, 0);
    });

    test('blur parses and reports without running', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, 'priority:high');
        await blur(INPUT);

        assert.strictEqual(this.changes.length, 1);
        assert.strictEqual(this.runs, 0);
        assert.dom(INPUT).hasValue('((Issue.priority : High))');
    });

    test('an outside tree change updates the text', async function (assert) {
        this.set('tree', parse('status:done', this.schema).tree);
        await settled();

        assert.dom(INPUT).hasValue('((Issue.status : done))');
    });

    test('coloured tokens are text, not HTML', async function (assert) {
        this.set('tree', parse('status:done', this.schema).tree);
        await settled();

        assert.dom('[data-ez-query-text] .ez-search-query-text__token--field').exists();
        assert.dom('[data-ez-query-text] .ez-search-query-text__token--operator').exists();
        assert.dom('[data-ez-query-text]').hasText('((Issue.status : done))');

        let { tree, errors } = parse('"<b>x</b>"', this.schema);
        assert.deepEqual(errors, []);
        assert.strictEqual(tree.children.length, 1);
        this.set('tree', tree);
        await settled();
        assert.dom('[data-ez-query-text]').includesText('<b>x</b>');
        assert.dom('[data-ez-query-text] b').doesNotExist();
    });

    test('Ctrl+Enter after focusing an existing query runs it instead of accepting a suggestion', async function (assert) {
        this.set('tree', parse('status:done', this.schema).tree);
        await settled();
        await focus(INPUT);
        await triggerKeyEvent(INPUT, 'keydown', 'Enter', { ctrlKey: true });

        assert.strictEqual(this.runs, 1);
        assert.dom(INPUT).hasValue('((Issue.status : done))');
    });

    test('keys are ignored during IME composition', async function (assert) {
        await focus(INPUT);
        await fillIn(INPUT, 'prio');
        await triggerKeyEvent(INPUT, 'keydown', 'Enter', { isComposing: true });

        assert.dom(INPUT).hasValue('prio');
        assert.strictEqual(this.runs, 0);
    });
});

module('Integration | Component | ez-search/search-bar placement', function (hooks) {
    setupRenderingTest(hooks);

    const originals = {};

    function stubViewport(width, height) {
        for (const [name, value] of [['innerWidth', width], ['innerHeight', height]]) {
            Object.defineProperty(window, name, { configurable: true, get: () => value });
        }
    }

    hooks.beforeEach(async function () {
        this.owner.register('service:acl', AclStub);
        this.schema = issueQuerySchema();
        originals.width = window.innerWidth;
        originals.height = window.innerHeight;
        await render(hbs`<div data-test-spacer><EzSearch::SearchBar @tree={{null}} @schema={{this.schema}} @placeholder="Search" /></div>`);
    });

    hooks.afterEach(function () {
        stubViewport(originals.width, originals.height);
    });

    async function openMenu() {
        await focus(INPUT);
        await fillIn(INPUT, '');
    }

    test('the menu has no placement class when there is room right and below', async function (assert) {
        const rect = find('[data-ez-search-bar]').getBoundingClientRect();
        stubViewport(rect.left + 5000, rect.bottom + 5000);
        await openMenu();

        assert.dom('[data-ez-menu]').doesNotHaveClass('ez-search-bar__menu--end');
        assert.dom('[data-ez-menu]').doesNotHaveClass('ez-search-bar__menu--up');
    });

    test('the menu grows left when there is no room to the right', async function (assert) {
        const rect = find('[data-ez-search-bar]').getBoundingClientRect();
        stubViewport(rect.left + 100, rect.bottom + 5000);
        await openMenu();

        assert.dom('[data-ez-menu]').hasClass('ez-search-bar__menu--end');
        assert.dom('[data-ez-menu]').doesNotHaveClass('ez-search-bar__menu--up');
    });

    test('the menu opens above when there is no room below', async function (assert) {
        const rect = find('[data-ez-search-bar]').getBoundingClientRect();
        stubViewport(rect.left + 5000, rect.bottom + 20);
        await openMenu();

        assert.dom('[data-ez-menu]').hasClass('ez-search-bar__menu--up');
        assert.dom('[data-ez-menu]').doesNotHaveClass('ez-search-bar__menu--end');
    });

    test('the placement is measured again when the window resizes', async function (assert) {
        const rect = find('[data-ez-search-bar]').getBoundingClientRect();
        stubViewport(rect.left + 5000, rect.bottom + 5000);
        await openMenu();
        assert.dom('[data-ez-menu]').doesNotHaveClass('ez-search-bar__menu--end');

        stubViewport(rect.left + 100, rect.bottom + 5000);
        window.dispatchEvent(new Event('resize'));
        await settled();
        assert.dom('[data-ez-menu]').hasClass('ez-search-bar__menu--end');
    });
});

module('Integration | Component | ez-search/search-bar menu anchor', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.schema = issueQuerySchema();
    });

    async function openMenu() {
        // a 320px row whose bar starts 48px in and is 150px wide
        Object.assign(find('.test-row').style, { width: '320px', paddingLeft: '48px', boxSizing: 'border-box' });
        Object.assign(find('.test-bar').style, { width: '150px' });
        await focus(INPUT);
        await fillIn(INPUT, '');
    }

    test('with an anchor the menu has the left and right edges of the anchor', async function (assert) {
        await render(hbs`<div class="test-row"><div class="test-bar"><EzSearch::SearchBar @tree={{null}} @schema={{this.schema}} @placeholder="Search" @menuAnchor=".test-row" /></div></div>`);
        await openMenu();

        const row = find('.test-row').getBoundingClientRect();
        const menu = find('[data-ez-menu]').getBoundingClientRect();
        assert.strictEqual(Math.round(menu.left), Math.round(row.left), 'left edges match');
        assert.strictEqual(Math.round(menu.right), Math.round(row.right), 'right edges match');
        assert.ok(menu.top >= row.bottom - 1, 'opens below the row');
    });

    test('without an anchor the menu follows the input', async function (assert) {
        await render(hbs`<div class="test-row"><div class="test-bar"><EzSearch::SearchBar @tree={{null}} @schema={{this.schema}} @placeholder="Search" /></div></div>`);
        await openMenu();

        const bar = find('[data-ez-search-bar]').getBoundingClientRect();
        const menu = find('[data-ez-menu]').getBoundingClientRect();
        assert.strictEqual(Math.round(menu.left), Math.round(bar.left), 'starts at the input');
    });
});
