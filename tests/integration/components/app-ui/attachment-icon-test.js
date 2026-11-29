/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | attachment-icon', function (hooks) {
    setupRenderingTest(hooks);
    let scenarios = [
        ['text/presentation', 'app-ui-icon fa fa-file-powerpoint-o'],
        ['text/powerpoint', 'app-ui-icon fa fa-file-powerpoint-o'],
        ['text/document', 'app-ui-icon fa fa-file-word-o'],
        ['text/word', 'app-ui-icon fa fa-file-word-o'],
        ['text/excel', 'app-ui-icon fa fa-file-excel-o'],
        ['text/spreadsheet', 'app-ui-icon fa fa-file-excel-o'],
        ['text/pdf', 'app-ui-icon fa fa-file-pdf-o'],
        ['archive/zip', 'app-ui-icon fa fa-file-archive-o'],
        ['archive/tar', 'app-ui-icon fa fa-file-archive-o'],
        ['archive/rar', 'app-ui-icon fa fa-file-archive-o'],
        ['archive/compress', 'app-ui-icon fa fa-file-archive-o'],
        ['audio/mp3', 'app-ui-icon fa fa-file-audio-o'],
        ['application/php', 'app-ui-icon fa fa-file-code-o'],
        ['image/jpeg', 'app-ui-icon fa fa-file-image-o'],
        ['text/html', 'app-ui-icon fa fa-file-text-o'],
        ['video/mpeg', 'app-ui-icon fa fa-file-video-o'],
        ['font/ttf', 'app-ui-icon fa fa-font'],
        ['something/else', 'app-ui-icon fa fa-file-o'],
        ['code/file', 'app-ui-icon fa fa-file-o']
    ];

    test('it renders', async function (assert) {
        for (var i = 0; i < scenarios.length; i++) {
            this.set('inputValue', scenarios[i][0]);
            await render(hbs`
                <AppUi::AttachmentIcon 
                    @mime={{this.inputValue}}
                />
            `);

            // Accessing 'i' tag inside span element and assertion is done on the basis of class name. 
            assert.equal(this.element.querySelector('span i').getAttribute('class'), `${scenarios[i][1]}`);
        }
    });
});
