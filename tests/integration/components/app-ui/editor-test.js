/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, focus, blur, click, settled, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';
import { isEditorEmpty } from 'prometheus/utils/ui/editor-empty';

module('Integration | Component | app-ui/editor', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:acl', AclStub);
    });

    test('it renders a bare box without a label', async function (assert) {
        await render(hbs`<AppUi::Editor @value="<p>Hi</p>" />`);

        assert.dom('[data-app-ui-editor] .toast-ui-editor').exists();
        assert.dom('[data-form-field="label"]').doesNotExist();
    });

    test('it shows the label, required mark and message after blur', async function (assert) {
        this.set('validated', null);
        this.set('validate', (value) => this.set('validated', value));
        await render(hbs`<AppUi::Editor @value="" @label="Description" @required={{true}} @message="Required" @validate={{this.validate}} />`);

        assert.dom('[data-form-field="label"]').includesText('Description');
        assert.dom('[data-form-field="label"] .required').exists();
        assert.dom('[data-app-ui-editor-message]').doesNotExist();

        await focus('.tui-editor-contents[contenteditable="true"]');
        await blur('.tui-editor-contents[contenteditable="true"]');

        assert.strictEqual(this.validated, '', 'validate gets the content');
        assert.dom('[data-app-ui-editor-message]').hasText('Required');
    });

    test('a user without access does not see it', async function (assert) {
        this.owner.register('service:acl', class extends AclStub {
            checkAccess() {
                return false;
            }
        });
        await render(hbs`<AppUi::Editor @value="x" @aclContext="nothing.nobody" />`);

        assert.dom('[data-app-ui-editor]').doesNotExist();
    });

    test('readonly shows the viewer, not the editor', async function (assert) {
        await render(hbs`<AppUi::Editor @value="<p>Read me</p>" @readonly={{true}} />`);

        assert.dom('[data-app-ui-editor-viewer]').exists();
        assert.dom('[data-app-ui-editor] .toast-ui-editor').doesNotExist();
        assert.dom('[data-app-ui-editor-viewer]').includesText('Read me');
    });

    test('disabled makes the box inert', async function (assert) {
        await render(hbs`<AppUi::Editor @value="x" @disabled={{true}} />`);

        assert.dom('[data-app-ui-editor]').hasClass('app-ui-editor-disabled');
        assert.dom('.app-ui-editor-box').hasAttribute('inert');
    });

    test('it edits in WYSIWYG unless @editType says markdown', async function (assert) {
        await render(hbs`<AppUi::Editor @value="x" />`);
        assert.dom('[data-app-ui-editor] .te-ww-mode').exists('WYSIWYG by default');

        await render(hbs`<AppUi::Editor @value="Use _x_ and *y*" @output="markdown" @editType="markdown" />`);
        assert.dom('[data-app-ui-editor] .te-md-mode').exists('markdown when asked');
        assert.dom('[data-app-ui-editor] .te-ww-mode').doesNotExist();
    });

    test('in markdown mode @onChange gets the text exactly as typed', async function (assert) {
        let prompt = 'Use {{var}}, _x_ and *y*\n\n```\ncode\n```';
        this.set('changed', null);
        this.set('onChange', (value) => this.set('changed', value));
        await render(hbs`<AppUi::Editor @value="" @output="markdown" @editType="markdown" @onChange={{this.onChange}} />`);

        document.querySelector('[data-app-ui-editor] .te-md-container .CodeMirror').CodeMirror.setValue(prompt);
        await settled();

        assert.strictEqual(this.changed, prompt, 'no WYSIWYG round trip rewrites it');
    });

    module('line range', function () {
        const lines = (n) => Array.from({ length: n }, (_, i) => `<p>Line ${i + 1}</p>`).join('');
        const scroller = () => document.querySelector('.te-ww-container > .te-editor');

        test('it starts about 3 lines tall, grows and stops at 9 with internal scroll', async function (assert) {
            this.set('value', '');
            await render(hbs`<AppUi::Editor @minLines={{3}} @maxLines={{9}} @value={{this.value}} />`);
            assert.dom('[data-app-ui-editor]').hasClass('app-ui-editor--lines');
            let start = scroller().offsetHeight;
            assert.ok(start >= 60, `at least 3 lines (${start}px)`);
            assert.ok(start <= 90, `about 3 lines (${start}px)`);

            this.set('value', lines(6));
            await settled();
            let six = scroller().offsetHeight;
            assert.ok(six > start + 30, `it grows (${six}px)`);

            this.set('value', lines(20));
            await settled();
            let capped = scroller().offsetHeight;
            let cap = parseFloat(getComputedStyle(scroller()).maxHeight);
            assert.ok(Math.abs(capped - cap) < 2, `it stops at the 9-line cap (${capped}px of ${cap}px)`);
            assert.ok(cap > start * 2.5, `the cap is 9 lines, not 5 (${cap}px)`);
            assert.ok(cap < start * 4, `the cap is not unbounded (${cap}px)`);
            assert.ok(scroller().scrollHeight > scroller().clientHeight, 'the rest scrolls inside');
            assert.dom('.te-toolbar-section').isVisible();
        });

        test('a click at the bottom of the empty box focuses the editable element', async function (assert) {
            await render(hbs`<AppUi::Editor @minLines={{3}} @maxLines={{9}} @value="" />`);
            const box = document.querySelector('.app-ui-editor-box');
            const rect = box.querySelector('.te-ww-container > .te-editor').getBoundingClientRect();
            const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 4);
            await click(hit);
            assert.ok(document.activeElement.closest('.te-ww-container [contenteditable="true"]'), 'the editable element has focus');
        });

        test('compact: a click in the box beside the controls focuses the editable element', async function (assert) {
            await render(hbs`<AppUi::Editor @compact={{true}} @value=""><:actions><button type="button">Send</button></:actions></AppUi::Editor>`);
            await click('.app-ui-editor-box');
            assert.ok(document.activeElement.closest('.te-ww-container [contenteditable="true"]'), 'the editable element has focus');
        });

        test('odd values are clamped and compact wins', async function (assert) {
            await render(hbs`<AppUi::Editor @minLines={{-2}} @maxLines={{1}} @value="" />`);
            assert.dom('[data-app-ui-editor]').hasAttribute('style', /min-lines: 1; --app-ui-editor-max-lines: 1/);
            await render(hbs`<AppUi::Editor @compact={{true}} @minLines={{3}} @maxLines={{9}} @value="" />`);
            assert.dom('[data-app-ui-editor]').doesNotHaveClass('app-ui-editor--lines');
        });

        test('without the args the height is unchanged', async function (assert) {
            await render(hbs`<AppUi::Editor @value="" />`);
            assert.dom('[data-app-ui-editor]').doesNotHaveClass('app-ui-editor--lines');
            assert.ok(document.querySelector('.toast-ui-editor').offsetHeight >= 250, 'Toast UI default height');
        });
    });

    module('compact', function () {
        const EDITABLE = '.tui-editor-contents[contenteditable="true"]';
        const lines = (n) => Array.from({ length: n }, (_, i) => `<p>Line ${i + 1}</p>`).join('');

        test('it renders one line high, grows with the content and caps at about five lines', async function (assert) {
            this.set('value', '');
            await render(hbs`<AppUi::Editor @compact={{true}} @value={{this.value}} />`);

            let box = document.querySelector('.app-ui-editor-box');
            let scroller = document.querySelector('.te-ww-container > .te-editor');
            let oneLine = box.offsetHeight;
            assert.ok(oneLine >= 44, `at least a 44px box (${oneLine}px)`);
            assert.ok(oneLine <= 50, `one line high (${oneLine}px)`);
            assert.dom('[data-app-ui-editor]').hasClass('app-ui-editor--compact');

            this.set('value', lines(3));
            await settled();
            let threeLines = box.offsetHeight;
            assert.ok(threeLines > oneLine + 20, `it grows with the content (${threeLines}px)`);

            this.set('value', lines(12));
            await settled();
            let capped = box.offsetHeight;
            assert.ok(capped < oneLine * 4, `it stops growing at about five lines (${capped}px)`);
            assert.ok(scroller.scrollHeight > scroller.clientHeight, 'the rest scrolls inside');
        });

        test('the mode tabs are hidden and Aa shows and hides the toolbar', async function (assert) {
            await render(hbs`<AppUi::Editor @compact={{true}} @value="x" />`);

            assert.dom('.te-mode-switch-section').isNotVisible('no mode tabs');
            assert.dom('.te-toolbar-section').isNotVisible('the toolbar starts hidden');
            assert.dom('[data-app-ui-editor-format]').hasAttribute('aria-pressed', 'false');
            assert.dom('[data-app-ui-editor-format]').hasAttribute('aria-label', 'Formatting');

            await click('[data-app-ui-editor-format]');
            assert.dom('.te-toolbar-section').isVisible('Aa shows the toolbar');
            assert.dom('[data-app-ui-editor-format]').hasAttribute('aria-pressed', 'true');

            await click('[data-app-ui-editor-format]');
            assert.dom('.te-toolbar-section').isNotVisible('Aa hides it again');
            assert.dom('[data-app-ui-editor-format]').hasAttribute('aria-pressed', 'false');
        });

        test('the actions block renders inside the box', async function (assert) {
            await render(hbs`
                <AppUi::Editor @compact={{true}} @value="x">
                    <:actions><button type="button" data-test-send>Send</button></:actions>
                </AppUi::Editor>
            `);

            assert.dom('.app-ui-editor-box [data-app-ui-editor-controls] [data-test-send]').exists();
        });

        test('a non-compact editor has no Aa button, actions or compact class', async function (assert) {
            await render(hbs`
                <AppUi::Editor @value="x">
                    <:actions><button type="button" data-test-send>Send</button></:actions>
                </AppUi::Editor>
            `);

            assert.dom('[data-app-ui-editor]').doesNotHaveClass('app-ui-editor--compact');
            assert.dom('[data-app-ui-editor-format]').doesNotExist();
            assert.dom('[data-test-send]').doesNotExist();
            assert.dom('.te-toolbar-section').isVisible('the toolbar shows as before');
        });

        test('submit, clear and image still fire', async function (assert) {
            let submitted = [];
            let images = [];
            this.set('onSubmit', (value) => submitted.push(value));
            this.set('onImage', async (blob) => {
                images.push(blob.name);
                return { url: 'http://img/shot.png', alt: 'shot.png' };
            });
            await render(hbs`<AppUi::Editor @compact={{true}} @value="<p>Hello</p>" @clearEvent="clear-compact"
                @onSubmit={{this.onSubmit}} @onImage={{this.onImage}} />`);

            let editable = document.querySelector(EDITABLE);
            editable.focus();
            editable.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));
            await settled();
            assert.strictEqual(submitted.length, 1, 'Ctrl+Enter submits');
            assert.ok(submitted[0].includes('Hello'));

            let data = new DataTransfer();
            data.items.add(new File([new Uint8Array(10)], 'shot.png', { type: 'image/png' }));
            editable.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
            await waitUntil(() => images.length > 0, { timeout: 2000 });
            assert.deepEqual(images, ['shot.png'], 'a pasted image goes to @onImage');

            assert.dom(EDITABLE).includesText('Hello');
            this.owner.lookup('service:pub-sub').trigger('clear-compact');
            await settled();
            assert.dom(EDITABLE).doesNotIncludeText('Hello', 'the clear event empties it');
        });
    });

    test('isEditorEmpty strips tags and whitespace', function (assert) {
        assert.true(isEditorEmpty('<p><br></p>'));
        assert.true(isEditorEmpty('<p>&nbsp; </p>'));
        assert.true(isEditorEmpty(''));
        assert.true(isEditorEmpty(undefined));
        assert.false(isEditorEmpty('<p>a</p>'));
        assert.false(isEditorEmpty('<p><img src="x.png"></p>'));
    });
});
