/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

/**
 * The height in px of a length token (e.g. `var(--p4m-shell-header-height)`), measured on a probe element
 *
 * @param {String} length A CSS length
 * @return {Number}
 */
function measure(length) {
  let probe = document.createElement('div');
  probe.style.height = length;
  probe.style.position = 'absolute';
  document.body.appendChild(probe);
  let height = probe.offsetHeight;
  probe.remove();

  return height;
}

module(
  'Integration | Styles | split view pages fill the phone window',
  function (hooks) {
    setupRenderingTest(hooks);

    // aprom-5603: the wrapper of the ideas, threads and people pages ends exactly at the tab bar on phones, so the pane
    // scrolls and its sticky composer rests on the bar with no gap.
    for (let wrapper of [
      'idea-wrapper',
      'conversation-wrapper',
      'people-wrapper',
    ]) {
      test(`with the phone tab bar .${wrapper} fills the window from the header to the tab bar`, async function (assert) {
        this.set('wrapper', wrapper);
        await render(hbs`
                <nav class="app-layouts-phone-tab-bar" hidden></nav>
                <div class={{this.wrapper}} data-test-wrapper></div>`);

        let element = document.querySelector('[data-test-wrapper]');
        let style = getComputedStyle(element);
        let gutter = measure('var(--p4m-page-gutter-phone)');
        let expected =
          window.innerHeight -
          measure('var(--p4m-shell-header-height)') -
          measure('var(--p4m-shell-tab-bar-height)') -
          measure('env(safe-area-inset-bottom, 0px)') -
          gutter;

        assert.ok(
          Math.abs(element.offsetHeight - expected) <= 1,
          `height ${element.offsetHeight} is ${expected}`,
        );
        assert.strictEqual(
          style.marginBottom,
          `${-gutter}px`,
          'takes back the page root bottom gutter',
        );
        assert.strictEqual(
          style.minHeight,
          `${measure('24rem')}px`,
          'a short screen keeps usable panes',
        );
      });

      test(`without the phone tab bar .${wrapper} keeps its tablet and desktop height`, async function (assert) {
        this.set('wrapper', wrapper);
        await render(hbs`<div class={{this.wrapper}} data-test-wrapper></div>`);

        let style = getComputedStyle(
          document.querySelector('[data-test-wrapper]'),
        );

        assert.strictEqual(style.marginBottom, '0px');
        assert.strictEqual(
          style.minHeight,
          `${measure('48rem')}px`,
          'the desktop minimum height stays',
        );
      });
    }
  },
);
