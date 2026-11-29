/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { THEME_STORAGE_KEY, DARK_QUERY } from 'prometheus/services/theme';

function memoryStorage(items = {}) {
	return {
		items,
		getItem: (key) => items[key] ?? null,
		setItem: (key, value) => {
			items[key] = value;
		},
		removeItem: (key) => {
			delete items[key];
		}
	};
}

function fakeMedia(matches) {
	let listeners = [];
	let query = {
		matches,
		media: null,
		addEventListener: (type, listener) => listeners.push(listener),
		removeEventListener: (type, listener) => {
			listeners = listeners.filter((l) => l !== listener);
		}
	};
	return {
		query,
		listenerCount: () => listeners.length,
		change(value) {
			query.matches = value;
			listeners.forEach((listener) => listener({ matches: value }));
		},
		matchMedia(media) {
			query.media = media;
			return query;
		}
	};
}

module('Unit | Service | theme', function (hooks) {
	setupTest(hooks);

	hooks.beforeEach(function () {
		this.root = document.createElement('div');
		this.theme = this.owner.lookup('service:theme');
		this.theme.root = this.root;
	});

	test('with no choice it follows the system preference, live', function (assert) {
		let media = fakeMedia(true);
		this.theme.storage = memoryStorage();
		this.theme.matchMedia = media.matchMedia;

		this.theme.setup();
		assert.strictEqual(media.query.media, DARK_QUERY);
		assert.strictEqual(this.theme.preference, null);
		assert.strictEqual(this.root.getAttribute('data-theme'), 'dark');

		media.change(false);
		assert.strictEqual(this.theme.theme, 'light');
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light');
	});

	test('a stored choice wins over the system preference', function (assert) {
		let media = fakeMedia(true);
		this.theme.storage = memoryStorage({ [THEME_STORAGE_KEY]: 'light' });
		this.theme.matchMedia = media.matchMedia;

		this.theme.setup();
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light');

		media.change(true);
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light', 'a system change does not override it');
	});

	test('choose keeps the choice and applies it; null goes back to the system', function (assert) {
		let storage = memoryStorage();
		this.theme.storage = storage;
		this.theme.matchMedia = fakeMedia(false).matchMedia;
		this.theme.setup();

		this.theme.choose('dark');
		assert.strictEqual(storage.items[THEME_STORAGE_KEY], 'dark');
		assert.strictEqual(this.root.getAttribute('data-theme'), 'dark');

		this.theme.choose(null);
		assert.false(THEME_STORAGE_KEY in storage.items);
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light');

		this.theme.choose('purple');
		assert.strictEqual(this.theme.preference, null, 'an unknown theme means follow the system');
	});

	test('an unknown stored value means follow the system', function (assert) {
		this.theme.storage = memoryStorage({ [THEME_STORAGE_KEY]: 'sepia' });
		this.theme.matchMedia = fakeMedia(true).matchMedia;

		this.theme.setup();
		assert.strictEqual(this.theme.preference, null);
		assert.strictEqual(this.root.getAttribute('data-theme'), 'dark');
	});

	test('storage that throws means follow the system and keeps nothing', function (assert) {
		this.theme.storage = {
			getItem() {
				throw new Error('denied');
			},
			setItem() {
				throw new Error('full');
			},
			removeItem() {
				throw new Error('denied');
			}
		};
		this.theme.matchMedia = fakeMedia(false).matchMedia;

		this.theme.setup();
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light');
		this.theme.choose('dark');
		assert.strictEqual(this.root.getAttribute('data-theme'), 'dark', 'applied for this session');
		this.theme.setup();
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light', 'but not kept');
	});

	test('setup listens once and destroy stops listening', function (assert) {
		let media = fakeMedia(false);
		this.theme.storage = memoryStorage();
		this.theme.matchMedia = media.matchMedia;

		this.theme.setup();
		this.theme.setup();
		assert.strictEqual(media.listenerCount(), 1);

		this.theme.willDestroy();
		assert.strictEqual(media.listenerCount(), 0);
	});

	test('without matchMedia it is light', function (assert) {
		this.theme.storage = memoryStorage();
		this.theme.matchMedia = () => null;

		this.theme.setup();
		assert.strictEqual(this.root.getAttribute('data-theme'), 'light');
	});
});
