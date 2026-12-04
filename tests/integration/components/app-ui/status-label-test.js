/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | app-ui/status-label', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders the label and the status class', async function (assert) {
        this.set('status', 'inprogress');

        await render(hbs`<AppUi::StatusLabel @status={{this.status}} data-test-status />`);

        assert.dom('[data-test-status]').hasClass('app-ui-status-label');
        assert.dom('[data-test-status]').hasClass('inprogress');
        assert.dom('[data-test-status]').hasText(/\S/);
    });

    test('it never paints the database colour', async function (assert) {
        this.owner.lookup('service:store').push({
            data: { id: '1', type: 'issuestatus', attributes: { name: 'done', color: '#00a65a' } }
        });

        await render(hbs`<AppUi::StatusLabel @status="done" data-test-status />`);

        assert.dom('[data-test-status]').doesNotHaveAttribute('style');
    });

    test('it follows a changed status', async function (assert) {
        this.set('status', 'new');
        await render(hbs`<AppUi::StatusLabel @status={{this.status}} data-test-status />`);
        assert.dom('[data-test-status]').hasClass('new');

        this.set('status', 'done');
        assert.dom('[data-test-status]').hasClass('done').doesNotHaveClass('new');
    });

    ['done', 'complete', 'closed', 'deferred', 'pending', 'feedback', 'new', 'in_progress'].forEach((status) => {
        test(`inside .issue the ${status} label keeps its tint, not the solid status colour (aprom-5368)`, async function (assert) {
            this.set('status', status);

            await render(hbs`<div class="issue"><AppUi::StatusLabel @status={{this.status}} data-test-in-issue /></div><AppUi::StatusLabel @status={{this.status}} data-test-outside />`);

            const bg = (selector) => getComputedStyle(this.element.querySelector(selector)).backgroundColor;

            assert.strictEqual(bg('[data-test-in-issue]'), bg('[data-test-outside]'), 'the label looks the same inside and outside .issue');
        });
    });
});
