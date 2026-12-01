/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { FALLBACK, ICONS } from 'prometheus/utils/icon-set';

/**
 * Every icon name app/ passes to AppUi::Icon: the literals in templates and the names JS computes (navigation,
 * breadcrumbs, priorities, attachment types, sort orders, workflow categories, qualification types, the demos).
 * Add a name here when a caller starts using it, and draw it in utils/icon-set.js.
 */
const APP_ICON_NAMES = [
  'android', 'angle-double-down', 'angle-double-left', 'angle-double-right', 'angle-double-up', 'angle-left',
  'angle-right', 'archive', 'arrow-down', 'arrow-left', 'arrow-up', 'arrows', 'arrows-alt', 'at', 'ban', 'bars',
  'bell', 'bell-o', 'bell-slash-o', 'birthday-cake', 'bolt', 'book', 'bookmark', 'bookmark-o', 'briefcase', 'bug',
  'bullseye', 'calendar', 'calendar-o', 'calendar-times-o', 'caret-down', 'caret-left', 'caret-right', 'caret-up',
  'certificate', 'chain-broken', 'check', 'check-circle', 'check-square', 'chevron-down', 'chevron-left',
  'chevron-right', 'circle', 'circle-o', 'circle-o-notch', 'clock-o', 'cloud-download', 'code', 'code-fork', 'cog',
  'cogs', 'columns', 'comment-o', 'comments', 'comments-o', 'compress', 'cubes', 'dashboard', 'diamond',
  'dot-circle-o', 'download', 'edit', 'ellipsis-v', 'envelope', 'exclamation-circle', 'exclamation-triangle',
  'expand', 'external-link', 'eye', 'eye-slash', 'file-archive-o', 'file-audio-o', 'file-code-o', 'file-excel-o',
  'file-image-o', 'file-o', 'file-pdf-o', 'file-powerpoint-o', 'file-text-o', 'file-video-o', 'file-word-o',
  'files-o', 'filter', 'flag', 'flag-o', 'floppy-o', 'folder-open', 'font', 'gantt', 'github', 'gitlab',
  'graduation-cap', 'heart', 'heart-o', 'history', 'hourglass-half', 'inbox', 'info-circle', 'key', 'language',
  'level-up', 'lightbulb-o', 'link', 'linkedin', 'lock', 'minus', 'minus-square-o', 'moon-o', 'object-group', 'paper-plane',
  'paperclip', 'pencil', 'picture-o', 'play', 'plug', 'plus', 'refresh', 'search', 'search-minus', 'search-plus',
  'sitemap', 'skype', 'slack', 'sliders', 'sort', 'sort-amount-asc', 'sort-amount-desc', 'sort-asc', 'sort-desc',
  'spinner', 'square-o', 'sun-o', 'tag', 'tags', 'tasks', 'th-large', 'thumbs-down', 'thumbs-o-down', 'thumbs-o-up',
  'thumbs-up', 'ticket', 'times', 'times-circle', 'toggle-off', 'toggle-on', 'trash', 'trash-o', 'undo', 'unlock',
  'user', 'users', 'warning', 'wrench',
];

module('Integration | Component | app-ui/icon', function (hooks) {
  setupRenderingTest(hooks);

  test('it draws the line icon inside the Font Awesome element, hidden from assistive technology', async function (assert) {
    await render(hbs`<AppUi::Icon @name="users" />`);

    assert.dom('i').exists({ count: 1 });
    assert.strictEqual(
      this.element.querySelector('i').getAttribute('class'),
      'app-ui-icon fa fa-users',
    );
    assert.dom('i').hasAttribute('aria-hidden', 'true');
    assert.dom('i').hasText('');
    assert.dom('i').doesNotHaveAttribute('data-icon-unknown');
    assert.dom('i svg.app-ui-icon-svg').exists({ count: 1 });
    assert.dom('i svg').hasAttribute('viewBox', '0 0 24 24');
    assert.dom('i svg').hasAttribute('stroke', 'currentColor');
    assert.dom('i svg').hasAttribute('aria-hidden', 'true');
    assert.dom('i svg').hasAttribute('focusable', 'false');
    assert.strictEqual(this.element.querySelector('i svg path').getAttribute('d'), ICONS.users.d);
  });

  test('a filled or mirrored icon draws its fill and transform', async function (assert) {
    await render(hbs`<AppUi::Icon @name="thumbs-down" />`);

    assert.dom('i svg path').exists({ count: 2 });
    assert.dom('i svg path[fill="currentColor"]').exists({ count: 1 });
    assert.dom('i svg g').hasAttribute('transform', ICONS['thumbs-down'].transform);
  });

  test('an alias draws the icon it stands for', async function (assert) {
    await render(hbs`<AppUi::Icon @name="trash-o" />`);

    assert.dom('i').hasClass('fa-trash-o');
    assert.strictEqual(this.element.querySelector('i svg path').getAttribute('d'), ICONS.trash.d);
  });

  test('an unknown name draws the fallback and is marked', async function (assert) {
    await render(hbs`<AppUi::Icon @name="no-such-icon" />`);

    assert.dom('i').hasAttribute('data-icon-unknown', 'true');
    assert.strictEqual(this.element.querySelector('i svg path').getAttribute('d'), FALLBACK.d);
  });

  test('without a name nothing is drawn', async function (assert) {
    await render(hbs`<AppUi::Icon />`);

    assert.dom('i').exists({ count: 1 });
    assert.dom('i svg').doesNotExist();
    assert.dom('i').doesNotHaveAttribute('data-icon-unknown');
  });

  test('every icon name used in app/ is in the icon set', async function (assert) {
    this.set('name', null);
    await render(hbs`<AppUi::Icon @name={{this.name}} data-test-icon />`);

    let unknown = [];
    for (let name of APP_ICON_NAMES) {
      this.set('name', name);
      if (this.element.querySelector('[data-test-icon]').hasAttribute('data-icon-unknown')) {
        unknown.push(name);
      }
      assert.dom('[data-test-icon] svg path').exists(`${name} draws`);
    }
    assert.deepEqual(unknown, [], 'no icon name falls back');
  });

  test('it strips a leading fa- from the name', async function (assert) {
    this.set('name', 'fa-cog');
    await render(hbs`<AppUi::Icon @name={{this.name}} />`);
    assert.strictEqual(
      this.element.querySelector('i').getAttribute('class'),
      'app-ui-icon fa fa-cog',
    );

    this.set('name', 'bell');
    assert.strictEqual(
      this.element.querySelector('i').getAttribute('class'),
      'app-ui-icon fa fa-bell',
    );
  });

  test('it carries the bare icon name as data-icon', async function (assert) {
    this.set('name', 'fa-cog');
    await render(hbs`<AppUi::Icon @name={{this.name}} />`);
    assert.dom('i').hasAttribute('data-icon', 'cog');

    this.set('name', 'trash-o');
    assert.dom('i').hasAttribute('data-icon', 'trash-o');

    this.set('name', null);
    assert.dom('i').doesNotHaveAttribute('data-icon');
  });

  test('@fixedWidth adds fa-fw', async function (assert) {
    await render(hbs`<AppUi::Icon @name="users" @fixedWidth={{true}} />`);
    assert.dom('i').hasClass('fa-fw');
  });

  test('@spin adds fa-spin', async function (assert) {
    await render(hbs`<AppUi::Icon @name="refresh" @spin={{true}} />`);
    assert.dom('i').hasClass('fa-spin');
  });

  test('@size adds each Font Awesome size and ignores unknown ones', async function (assert) {
    this.set('size', 'lg');
    await render(hbs`<AppUi::Icon @name="users" @size={{this.size}} />`);
    assert.dom('i').hasClass('fa-lg');

    for (let size of ['2x', '3x', '4x', '5x']) {
      this.set('size', size);
      assert.dom('i').hasClass(`fa-${size}`);
    }

    this.set('size', 'huge');
    assert.strictEqual(
      this.element.querySelector('i').getAttribute('class'),
      'app-ui-icon fa fa-users',
    );
  });

  test('the arguments combine in a fixed order', async function (assert) {
    await render(
      hbs`<AppUi::Icon @name="fa-spinner" @fixedWidth={{true}} @spin={{true}} @size="2x" />`,
    );
    assert.strictEqual(
      this.element.querySelector('i').getAttribute('class'),
      'app-ui-icon fa fa-spinner fa-fw fa-spin fa-2x',
    );
  });

  test('@label names the icon for assistive technology', async function (assert) {
    await render(hbs`<AppUi::Icon @name="trash" @label="Delete" />`);

    assert.dom('i').doesNotHaveAttribute('aria-hidden');
    assert.dom('i .sr-only').hasText('Delete');
    assert.dom('i svg').hasAttribute('aria-hidden', 'true');
  });

  test('classes, attributes and modifiers pass through', async function (assert) {
    this.set('clicked', 0);
    this.set('onClick', () => this.set('clicked', this.clicked + 1));
    await render(
      hbs`<AppUi::Icon @name="times" class="text-danger pull-right" title="Remove" data-test-icon {{on "click" this.onClick}} />`,
    );

    assert.dom('[data-test-icon]').hasClass('fa');
    assert.dom('[data-test-icon]').hasClass('fa-times');
    assert.dom('[data-test-icon]').hasClass('text-danger');
    assert.dom('[data-test-icon]').hasClass('pull-right');
    assert.dom('[data-test-icon]').hasAttribute('title', 'Remove');
    await click('[data-test-icon]');
    assert.strictEqual(this.clicked, 1);
  });

  test('a passed aria-hidden wins over the default', async function (assert) {
    await render(hbs`<AppUi::Icon @name="users" aria-hidden="false" />`);
    assert.dom('i').hasAttribute('aria-hidden', 'false');
  });
});
