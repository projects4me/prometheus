/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, fillIn, focus, blur, waitUntil, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';
import { issueQuerySchema } from '../../../helpers/query-schema';
import { chooseOption, chooseOptionAt, openSelect, selectOptions } from 'prometheus/tests/helpers/select';

// The computed colour of a token, read from a probe element (the menus take their colours from tokens).
function tokenColor(property, token) {
    const probe = document.createElement('div');
    probe.style[property] = `var(${token})`;
    document.body.appendChild(probe);
    const value = getComputedStyle(probe)[property];
    probe.remove();
    return value;
}

const INPUT = '[data-field="ez-search-input"] input, input[data-field="ez-search-input"]';
const DONE = '((Issue.status : done))';
const TWO = '((Issue.status : done) AND (Issue.priority : high))';

module('Integration | Component | ez-search-compact', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
        this.schema = issueQuerySchema();
        this.applied = [];
        this.onApply = (query) => this.applied.push(query);
        this.saved = [{ id: 's1', name: 'Done ones', query: DONE }];
        this.query = '';
        this.linear = false;
        this.saves = [];
        this.updates = [];
        this.changes = [];
        this.onSave = (query) => this.saves.push(query);
        this.onUpdate = (search, query) => this.updates.push([search.id, query]);
        this.onChange = (search) => this.changes.push(search && search.id);
    });

    async function show(full = false) {
        if (full) {
            await render(hbs`<EzSearch @schema={{this.schema}} @query={{this.query}} @savedSearches={{this.saved}}
              @onApply={{this.onApply}} @onSave={{this.onSave}} @onUpdateSavedSearch={{this.onUpdate}}
              @onSavedSearchChange={{this.onChange}} @aclContext="issue.read" />`);
        } else {
            await render(hbs`<EzSearchCompact @schema={{this.schema}} @query={{this.query}} @savedSearches={{this.saved}}
              @onApply={{this.onApply}} @onSave={{this.onSave}} @onUpdateSavedSearch={{this.onUpdate}}
              @onSavedSearchChange={{this.onChange}} @aclContext="issue.read" @linear={{this.linear}} />`);
        }
    }

    async function scenario(context, full) {
        context.applied = [];
        context.saves = [];
        context.updates = [];
        context.changes = [];
        await show(full);
        await click('[data-ez-search-apply]');
        await click('.app-ui-dropdown__trigger');
        await click('[data-ez-saved-item]');
        await focus(INPUT);
        await fillIn(INPUT, TWO);
        await blur(INPUT);
        await click('.app-ui-dropdown__trigger');
        await click('[data-ez-saved-update]');
        await focus(INPUT);
        await fillIn(INPUT, DONE);
        await blur(INPUT);
        await click('.app-ui-dropdown__trigger');
        await click('[data-ez-saved-save-new]');
        await click('[data-ez-search-clear]');

        return {
            applied: [...context.applied],
            saves: [...context.saves],
            updates: [...context.updates],
            changes: [...context.changes],
        };
    }

    for (const full of [false, true]) {
        test('the filter modal opens with one blank row; Search without filling it applies nothing', async function (assert) {
        await show();
        await click('[data-ez-builder-toggle]');
        assert.dom('[data-ez-condition]').exists({ count: 1 });
        assert.dom('[data-ez-incomplete]').doesNotExist();
        assert.dom('[data-ez-draft-query]').hasText('');
        await click('.app-ui-modal__footer [data-btn="save"]');
        assert.deepEqual(this.applied, []);
        assert.dom('[data-ez-filter-count]').doesNotExist();
    });

    test(`a focused saved item is highlighted (${full ? 'EzSearch' : 'EzSearchCompact'})`, async function (assert) {
            await show(full);
            await click('.app-ui-dropdown__trigger');
            const item = this.element.querySelector('[data-ez-saved-item]');
            item.focus();
            const style = getComputedStyle(item);
            // Both use the shared dropdown menu row.
            const expected = { background: tokenColor('backgroundColor', '--p4m-color-surface-hover'), color: tokenColor('color', '--p4m-color-text') };
            assert.notEqual(style.backgroundColor, 'rgba(0, 0, 0, 0)', 'has a background');
            assert.strictEqual(style.backgroundColor, expected.background, 'background');
            assert.strictEqual(style.color, expected.color, 'text colour');
        });
    }

    test('it takes the same arguments as EzSearch and gives the same callbacks', async function (assert) {
        const full = await scenario(this, true);
        const compact = await scenario(this, false);

        assert.ok(full.applied.length >= 3, 'the scenario applied');
        assert.deepEqual(compact, full);
    });

    test('multi-row: the bar row, the Saved and Filter row and the chips row', async function (assert) {
        this.query = TWO;
        await show();

        const top = (selector) => document.querySelector(selector).getBoundingClientRect().top;
        assert.dom('[data-ez-filter-count]').hasText('2');
        assert.dom('[data-ez-chip]').exists({ count: 2 });
        assert.ok(Math.abs(top('[data-ez-search-bar]') - top('[data-ez-search-apply]')) <= 4, 'bar and Search share row 1');
        assert.ok(Math.abs(top('[data-ez-search-apply]') - top('[data-ez-search-clear]')) <= 4, 'Search and Clear share row 1');
        assert.ok(top('[data-ez-saved]') > top('[data-ez-search-bar]') + 10, 'Saved is below the bar');
        assert.ok(Math.abs(top('[data-ez-saved]') - top('[data-ez-builder-toggle]')) <= 4, 'Saved and Filter share row 2');
        assert.ok(top('[data-ez-chips]') > top('[data-ez-saved]') + 10, 'the chips are on row 3');
        assert.dom('[data-ez-saved] [data-icon="bookmark-o"]').exists();
    });

    test('no badge or chips without conditions; Search and Clear apply', async function (assert) {
        await show();
        await click('[data-ez-search-apply]');
        assert.deepEqual(this.applied, [], 'nothing to apply yet');

        await focus(INPUT);
        await fillIn(INPUT, DONE);
        await blur(INPUT);
        await click('[data-ez-search-apply]');
        assert.deepEqual(this.applied, [DONE]);

        await click('[data-ez-search-clear]');
        assert.strictEqual(this.applied.length, 2);
        assert.dom('[data-ez-filter-count]').doesNotExist();
        assert.dom('[data-ez-chip]').doesNotExist();
    });

    test('removing a chip applies at once', async function (assert) {
        this.query = TWO;
        await show();
        await click('[data-ez-chip]');

        assert.strictEqual(this.applied.length, 1);
        assert.dom('[data-ez-chip]').exists({ count: 1 });
        assert.dom('[data-ez-filter-count]').hasText('1');
    });

    test('the active saved search shows its name', async function (assert) {
        await show();
        await click('.app-ui-dropdown__trigger');
        await click('[data-ez-saved-item]');

        assert.dom('[data-ez-saved] [data-icon="bookmark"]').exists();
        assert.dom('[data-ez-saved-name]').hasText('Done ones');
        assert.dom('[data-ez-saved-edited]').doesNotExist();
    });

    test('Save current search hands the query to @onSave', async function (assert) {
        this.query = DONE;
        await show();
        await click('.app-ui-dropdown__trigger');
        await click('[data-ez-save]');

        assert.deepEqual(this.saves, [DONE]);
    });

    test('multi-row: Search and Clear are icon-only buttons attached to the bar', async function (assert) {
        await render(hbs`<div style="width: 300px"><EzSearchCompact @schema={{this.schema}} @query={{this.query}}
          @savedSearches={{this.saved}} @onApply={{this.onApply}} @aclContext="issue.read" /></div>`);

        const search = document.querySelector('[data-ez-search-apply]');
        const clear = document.querySelector('[data-ez-search-clear]');
        const input = document.querySelector('[data-ez-search-bar]');
        assert.strictEqual(search.textContent.trim(), '', 'Search has no text');
        assert.strictEqual(clear.textContent.trim(), '', 'Clear has no text');
        assert.dom('[data-icon="search"]', search).exists();
        assert.dom('[data-icon="times"]', clear).exists();
        assert.dom(search).hasAttribute('title');
        assert.dom(clear).hasAttribute('aria-label');
        assert.ok(Math.abs(input.getBoundingClientRect().top - search.getBoundingClientRect().top) <= 4, 'on the bar row');
        const buttons = search.getBoundingClientRect().width + clear.getBoundingClientRect().width;
        assert.ok(input.getBoundingClientRect().width > buttons, 'the input is wider than both buttons');
    });

    test('linear: one row without chips', async function (assert) {
        this.linear = true;
        this.query = DONE;
        await show();

        const top = (selector) => document.querySelector(selector).getBoundingClientRect().top;
        ['[data-ez-saved]', '[data-ez-builder-toggle]', '[data-ez-search-apply]', '[data-ez-search-clear]'].forEach((selector) =>
            assert.ok(Math.abs(top(selector) - top('[data-ez-search-bar]')) <= 4, `${selector} shares the row of the bar`)
        );
        assert.dom('[data-ez-chips]').doesNotExist();
        assert.dom('[data-ez-search-apply]').hasAttribute('title');
    });

    test('the modal applies on Search', async function (assert) {
        this.query = DONE;
        await show();
        await click('[data-ez-builder-toggle]');
        assert.dom('dialog.app-ui-modal [data-ez-panel]').exists();

        await click('dialog.app-ui-modal [data-ez-remove-condition]');
        await click('dialog.app-ui-modal [data-btn="save"]');
        await waitUntil(() => !document.querySelector('dialog.app-ui-modal'));

        assert.strictEqual(this.applied.length, 1);
    });

    test('the modal discards on Cancel', async function (assert) {
        this.query = DONE;
        await show();
        await click('[data-ez-builder-toggle]');
        await click('dialog.app-ui-modal [data-ez-remove-condition]');
        assert.dom('dialog.app-ui-modal [data-ez-condition]').doesNotExist();
        await click('dialog.app-ui-modal [data-btn="cancel"]');
        await waitUntil(() => !document.querySelector('dialog.app-ui-modal'));
        await settled();

        assert.strictEqual(this.applied.length, 0);
        assert.dom(INPUT).hasValue(DONE);
        assert.dom('[data-ez-filter-count]').hasText('1');
    });

    test('the modal Clear empties the query and applies', async function (assert) {
        this.query = DONE;
        await show();
        await click('[data-ez-builder-toggle]');
        await click('dialog.app-ui-modal [data-btn="left"]');
        await waitUntil(() => !document.querySelector('dialog.app-ui-modal'));

        assert.strictEqual(this.applied.length, 1);
        assert.dom(INPUT).hasValue('');
    });
    test('the modal builder opens the Field and Operator lists inside the dialog and picks from them', async function (assert) {
        this.query = DONE;
        await show();
        await click('[data-ez-builder-toggle]');
        const FIELD = 'dialog.app-ui-modal [data-ez-condition] [data-field="ez-search.condition.field"]';
        const OPERATOR = 'dialog.app-ui-modal [data-ez-condition] [data-field="ez-search.condition.operator"]';

        await openSelect(FIELD);
        let fields = selectOptions();
        assert.ok(fields.length > 0, 'the field list opens');
        assert.ok(fields.every((option) => option.closest('dialog.app-ui-modal[open]')), 'the field list is inside the dialog');
        await chooseOption(FIELD, 'Subject');
        assert.dom(FIELD).includesText('Subject');

        await openSelect(OPERATOR);
        let operators = selectOptions();
        assert.ok(operators.length > 1, 'the operator list opens');
        assert.ok(operators.every((option) => option.closest('dialog.app-ui-modal[open]')), 'the operator list is inside the dialog');
        let second = operators[1].textContent.trim();
        await chooseOptionAt(OPERATOR, 1);
        assert.dom(OPERATOR).includesText(second);
    });
    module('narrow mode', function () {
        async function showNarrow(context, linear) {
            context.linear = linear;
            context.query = DONE;
            await render(hbs`<EzSearchCompact @schema={{this.schema}} @query={{this.query}} @savedSearches={{this.saved}}
              @activeSavedSearchId="s1" @onApply={{this.onApply}} @aclContext="issue.read" @linear={{this.linear}} @narrow={{true}} />`);
        }

        [false, true].forEach((linear) => {
            test(`narrow (${linear ? 'linear' : 'multi-row'}): icons only, one row of 36px controls, count kept`, async function (assert) {
                await showNarrow(this, linear);

                assert.dom('[data-ez-search-compact]').hasClass('ez-search-compact--narrow');
                assert.dom('[data-ez-saved-name]').hasClass('sr-only', 'the saved name is for screen readers only');
                assert.dom('[data-ez-saved-icon]').hasAttribute('title', 'Done ones');
                assert.dom('[data-ez-saved] .sr-only').hasText('Done ones');
                assert.dom('[data-ez-builder-toggle] .sr-only').exists('the Filter label is for screen readers only');
                assert.dom('[data-ez-filter-count]').hasText('1');
                assert.dom('[data-ez-search-apply]').hasAttribute('aria-label');
                assert.dom('[data-ez-search-clear]').hasAttribute('aria-label');

                // offsetWidth/offsetHeight ignore the test container's scale transform.
                let controls = [
                    '[data-ez-builder-toggle]',
                    '[data-ez-search-apply]',
                    '[data-ez-search-clear]',
                ].map((selector) => this.element.querySelector(selector));
                controls.forEach((el) => {
                    assert.strictEqual(el.offsetWidth, 36, 'a 36px wide control');
                    assert.strictEqual(el.offsetHeight, 36, 'a 36px high control');
                });
                let saved = this.element.querySelector('[data-ez-saved] .app-ui-button');
                let caret = saved.querySelector('[data-icon^="caret"]');
                assert.ok(caret, 'the saved trigger has its caret');
                let box = saved.getBoundingClientRect();
                let c = caret.getBoundingClientRect();
                assert.ok(c.width > 0, 'the caret is visible');
                assert.ok(c.left >= box.left, 'the caret starts inside the trigger');
                assert.ok(c.right <= box.right, 'the caret ends inside the trigger');
                assert.ok(saved.offsetWidth >= 36, 'the saved trigger is at least 36px wide');
                assert.strictEqual(saved.offsetHeight, 36, 'the saved trigger is 36px high');
                controls.push(saved);
                let tops = controls.map((el) => el.getBoundingClientRect().top);
                assert.ok(Math.max(...tops) - Math.min(...tops) < 1, 'the controls share one row');
            });
        });

        test('wide linear: the same 36px row, Filter an icon square, the saved trigger keeps its name', async function (assert) {
            this.query = DONE;
            await render(hbs`<EzSearchCompact @schema={{this.schema}} @query={{this.query}} @savedSearches={{this.saved}}
              @activeSavedSearchId="s1" @onApply={{this.onApply}} @aclContext="issue.read" @linear={{true}} @narrow={{false}} />`);

            assert.dom('[data-ez-search-compact]').doesNotHaveClass('ez-search-compact--narrow');
            assert.dom('[data-ez-saved-name]').hasText('Done ones');
            assert.dom('[data-ez-builder-toggle]').hasAttribute('aria-label');
            assert.notStrictEqual(this.element.querySelector('[data-ez-builder-toggle]').getAttribute('aria-label'), '', 'the Filter button has a name');
            assert.dom('[data-ez-builder-toggle] .sr-only').exists('the Filter text is screen-reader only');
            let controls = ['[data-ez-builder-toggle]', '[data-ez-search-apply]', '[data-ez-search-clear]'].map((selector) =>
                this.element.querySelector(selector)
            );
            controls.forEach((el) => {
                assert.strictEqual(el.offsetWidth, 36, 'a 36px wide control');
                assert.strictEqual(el.offsetHeight, 36, 'a 36px high control');
            });
            let saved = this.element.querySelector('[data-ez-saved] .app-ui-button');
            assert.strictEqual(saved.offsetHeight, 36, 'the saved trigger is 36px high');
            controls.push(saved);
            let tops = controls.map((el) => el.getBoundingClientRect().top);
            assert.ok(Math.max(...tops) - Math.min(...tops) < 1, 'the controls share one row');
        });

        test('wide keeps the labels and the saved name', async function (assert) {
            this.query = DONE;
            await render(hbs`<EzSearchCompact @schema={{this.schema}} @query={{this.query}} @savedSearches={{this.saved}}
              @activeSavedSearchId="s1" @aclContext="issue.read" @narrow={{false}} />`);

            assert.dom('[data-ez-search-compact]').doesNotHaveClass('ez-search-compact--narrow');
            assert.dom('[data-ez-saved-name]').hasText('Done ones');
            assert.dom('[data-ez-builder-toggle] .sr-only').doesNotExist();
        });
    });
});
