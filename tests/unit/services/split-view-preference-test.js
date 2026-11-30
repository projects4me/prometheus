/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

class MemoryStorage {
    items = new Map();
    getItem(key) {
        return this.items.has(key) ? this.items.get(key) : null;
    }
    setItem(key, value) {
        this.items.set(key, String(value));
    }
}

module('Unit | Service | split-view-preference', function (hooks) {
    setupTest(hooks);

    hooks.beforeEach(function () {
        this.service = this.owner.lookup('service:split-view-preference');
        this.service.storage = new MemoryStorage();
        this.owner.lookup('service:current-user').set('user', { id: 'u1' });
    });

    test('it keeps a layout per user and per page', function (assert) {
        this.service.write('threads', { widths: { list: 320 }, collapsed: ['details'], expanded: null });

        assert.deepEqual(this.service.read('threads'), { widths: { list: 320 }, collapsed: ['details'], expanded: null });
        assert.deepEqual(this.service.read('docs'), { widths: {}, collapsed: [], expanded: null }, 'another page has its own');
        assert.ok(this.service.storage.items.has('split-view:u1:threads'));

        this.owner.lookup('service:current-user').set('user', { id: 'u2' });
        assert.deepEqual(this.service.read('threads').widths, {}, 'another user has their own');
    });

    test('unreadable or broken storage gives the default layout, unwritable storage is ignored', function (assert) {
        this.service.storage.setItem('split-view:u1:threads', '{not json');
        assert.deepEqual(this.service.read('threads'), { widths: {}, collapsed: [], expanded: null });

        this.service.storage = {
            getItem() {
                throw new Error('denied');
            },
            setItem() {
                throw new Error('full');
            }
        };
        assert.deepEqual(this.service.read('threads'), { widths: {}, collapsed: [], expanded: null });
        this.service.write('threads', { widths: { list: 300 } });
        assert.ok(true, 'write does not throw');
    });
});
