/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | application-wrapper', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders', async function (assert) {
        await render(hbs`
            <AppLayouts::ApplicationWrapper />
        `);
        
        assert.dom('[data-test-application-wrapper]').hasClass('app-layouts-application-wrapper');
    });

    test('it adds the sidebar-mini modifier while the sidebar is mini', async function (assert) {
        const sidebar = this.owner.lookup('service:sidebar');
        Object.defineProperty(sidebar, 'isMini', { configurable: true, get: () => true });

        await render(hbs`<AppLayouts::ApplicationWrapper />`);

        assert.dom('[data-test-application-wrapper]').hasClass('app-layouts-application-wrapper--sidebar-mini');
    });
});
