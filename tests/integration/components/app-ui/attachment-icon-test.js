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
        ['text/presentation', 'file-powerpoint-o'],
        ['text/powerpoint', 'file-powerpoint-o'],
        ['text/document', 'file-word-o'],
        ['text/word', 'file-word-o'],
        ['text/excel', 'file-excel-o'],
        ['text/spreadsheet', 'file-excel-o'],
        ['text/pdf', 'file-pdf-o'],
        ['archive/zip', 'file-archive-o'],
        ['archive/tar', 'file-archive-o'],
        ['archive/rar', 'file-archive-o'],
        ['archive/compress', 'file-archive-o'],
        ['audio/mp3', 'file-audio-o'],
        ['application/php', 'file-code-o'],
        ['image/jpeg', 'file-image-o'],
        ['text/html', 'file-text-o'],
        ['video/mpeg', 'file-video-o'],
        ['font/ttf', 'font'],
        ['something/else', 'file-o'],
        ['code/file', 'file-o']
    ];

    test('it renders', async function (assert) {
        for (var i = 0; i < scenarios.length; i++) {
            this.set('inputValue', scenarios[i][0]);
            await render(hbs`
                <AppUi::AttachmentIcon 
                    @mime={{this.inputValue}}
                />
            `);

            // Accessing 'i' tag inside span element and assertion is done on the basis of the data-icon attribute. 
            assert.equal(this.element.querySelector('span i').getAttribute('data-icon'), `${scenarios[i][1]}`);
        }
    });
});
