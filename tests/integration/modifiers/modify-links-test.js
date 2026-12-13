import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render, settled } from '@ember/test-helpers';
import Service from '@ember/service';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Modifier | modify-links', function(hooks) {
	setupRenderingTest(hooks);

	test('it adds target="_blank" and rel="noopener noreferrer" to external links', async function(assert) {
		await render(hbs`
			<div {{modify-links}}>
				<a href="https://example.com">External Link</a>
			</div>
		`);

		const link = this.element.querySelector('a');
		assert.strictEqual(link.getAttribute('target'), '_blank', 'external link has target="_blank"');
		assert.strictEqual(link.getAttribute('rel'), 'noopener noreferrer', 'external link has rel="noopener noreferrer"');
	});

	test('it removes target and rel attributes from internal links', async function(assert) {
		this.set('currentOrigin', window.location.origin);
		await render(hbs`
			<div {{modify-links}}>
				<a href="{{this.currentOrigin}}/app/user/123" target="_blank" rel="noopener">Internal Link</a>
			</div>
		`);

		const link = this.element.querySelector('a');
		assert.strictEqual(link.getAttribute('target'), null, 'internal link has target removed');
		assert.strictEqual(link.getAttribute('rel'), null, 'internal link has rel removed');
	});

	test('it handles relative internal links correctly', async function(assert) {
		await render(hbs`
			<div {{modify-links}}>
				<a href="/app/user/123">Relative Internal Link</a>
			</div>
		`);

		const link = this.element.querySelector('a');
		assert.strictEqual(link.getAttribute('target'), null, 'relative internal link has target removed');
		assert.strictEqual(link.getAttribute('rel'), null, 'relative internal link has rel removed');
	});

	test('it processes multiple links correctly', async function(assert) {
		this.set('currentOrigin', window.location.origin);
		await render(hbs`
			<div {{modify-links}}>
				<a href="https://example.com">External Link 1</a>
				<a href="{{this.currentOrigin}}/app/user/123">Internal Link</a>
				<a href="https://google.com">External Link 2</a>
				<a href="/app/project/456">Relative Internal Link</a>
			</div>
		`);

		const links = this.element.querySelectorAll('a');
		assert.strictEqual(links.length, 4, 'all links are found');

		// External link 1
		assert.strictEqual(links[0].getAttribute('target'), '_blank', 'external link 1 has target="_blank"');
		assert.strictEqual(links[0].getAttribute('rel'), 'noopener noreferrer', 'external link 1 has rel');

		// Internal link
		assert.strictEqual(links[1].getAttribute('target'), null, 'internal link has target removed');
		assert.strictEqual(links[1].getAttribute('rel'), null, 'internal link has rel removed');

		// External link 2
		assert.strictEqual(links[2].getAttribute('target'), '_blank', 'external link 2 has target="_blank"');
		assert.strictEqual(links[2].getAttribute('rel'), 'noopener noreferrer', 'external link 2 has rel');

		// Relative internal link
		assert.strictEqual(links[3].getAttribute('target'), null, 'relative internal link has target removed');
		assert.strictEqual(links[3].getAttribute('rel'), null, 'relative internal link has rel removed');
	});

	test('it processes nested links correctly', async function(assert) {
		this.set('currentOrigin', window.location.origin);
		await render(hbs`
			<div {{modify-links}}>
				<div class="outer">
					<a href="https://example.com">External Link</a>
					<div class="inner">
						<a href="{{this.currentOrigin}}/app/user/123">Internal Link</a>
					</div>
				</div>
			</div>
		`);

		const externalLink = this.element.querySelector('a[href="https://example.com"]');
		const internalLink = this.element.querySelector('a[href*="/app/user/123"]');

		assert.strictEqual(externalLink.getAttribute('target'), '_blank', 'nested external link has target="_blank"');
		assert.strictEqual(externalLink.getAttribute('rel'), 'noopener noreferrer', 'nested external link has rel');

		assert.strictEqual(internalLink.getAttribute('target'), null, 'nested internal link has target removed');
		assert.strictEqual(internalLink.getAttribute('rel'), null, 'nested internal link has rel removed');
	});

	test('it handles links with existing attributes correctly', async function(assert) {
		await render(hbs`
			<div {{modify-links}}>
				<a href="https://example.com" target="_self" rel="nofollow">External Link with Attributes</a>
			</div>
		`);

		const link = this.element.querySelector('a');
		assert.strictEqual(link.getAttribute('target'), '_blank', 'external link target is overridden to _blank');
		assert.strictEqual(link.getAttribute('rel'), 'noopener noreferrer', 'external link rel is overridden to noopener noreferrer');
	});

	test('it handles invalid URLs gracefully without throwing errors', async function(assert) {
		await render(hbs`
			<div {{modify-links}}>
				<a href="javascript:void(0)">JavaScript Link</a>
				<a href="mailto:test@example.com">Email Link</a>
				<a href="#anchor">Anchor Link</a>
				<a href="">Empty Link</a>
			</div>
		`);

		// The modifier should not throw errors for invalid URLs
		// The try-catch block should handle these cases
		const links = this.element.querySelectorAll('a');
		assert.strictEqual(links.length, 4, 'all links are present');
		
		// Links with invalid URLs should remain unchanged (no errors thrown)
		// The try-catch will silently handle the error
		assert.ok(true, 'invalid URLs handled without errors');
	});

	module('clicks', function(clickHooks) {
		clickHooks.beforeEach(function() {
			let transitions = (this.transitions = []);
			this.owner.register('service:router', class extends Service {
				recognize(url) {
					if (url.startsWith('/api/')) {
						return { name: 'not-found' };
					}
					return url.startsWith('/app/') ? { name: 'app.page' } : null;
				}

				transitionTo(url) {
					transitions.push(url);
				}
			});
			// Keeps the test page where it is when the modifier leaves a click to the browser
			this.outcome = null;
			this.stopNavigation = (event) => {
				this.outcome = event.defaultPrevented ? 'routed' : 'default';
				event.preventDefault();
			};
			document.addEventListener('click', this.stopNavigation);
		});

		clickHooks.afterEach(function() {
			document.removeEventListener('click', this.stopNavigation);
		});

		test('a plain click on an internal link transitions instead of loading the page', async function(assert) {
			await render(hbs`<div {{modify-links}}><a href="/app/project/aprom/docs/12" data-test-link>Doc</a></div>`);
			await click('[data-test-link]');
			assert.deepEqual(this.transitions, ['/app/project/aprom/docs/12'], 'the router transitions to the link');
			assert.strictEqual(this.outcome, 'routed', 'the page load is prevented');
		});

		test('an internal link keeps its query string and hash', async function(assert) {
			await render(hbs`<div {{modify-links}}><a href="/app/project/aprom/issue/5?s_id=3#c" data-test-link>Issue</a></div>`);
			await click('[data-test-link]');
			assert.deepEqual(this.transitions, ['/app/project/aprom/issue/5?s_id=3#c']);
		});

		test('a click on an element inside an internal link transitions', async function(assert) {
			await render(hbs`<div {{modify-links}}><a href="/app/user/1"><strong data-test-inner>Jane</strong></a></div>`);
			await click('[data-test-inner]');
			assert.deepEqual(this.transitions, ['/app/user/1']);
		});

		test('an external link opens in a new tab and is not routed', async function(assert) {
			await render(hbs`<div {{modify-links}}><a href="https://github.com/projects4me" data-test-link>GitHub</a></div>`);
			assert.dom('[data-test-link]').hasAttribute('target', '_blank');
			assert.dom('[data-test-link]').hasAttribute('rel', 'noopener noreferrer');
			await click('[data-test-link]');
			assert.deepEqual(this.transitions, [], 'no transition');
			assert.strictEqual(this.outcome, 'default', 'the browser opens it');
		});

		for (let key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
			test(`a click with ${key} keeps the browser default`, async function(assert) {
				await render(hbs`<div {{modify-links}}><a href="/app/user/1" data-test-link>Jane</a></div>`);
				await click('[data-test-link]', { [key]: true });
				assert.deepEqual(this.transitions, []);
				assert.strictEqual(this.outcome, 'default');
			});
		}

		test('a middle click keeps the browser default', async function(assert) {
			await render(hbs`<div {{modify-links}}><a href="/app/user/1" data-test-link>Jane</a></div>`);
			await click('[data-test-link]', { button: 1 });
			assert.deepEqual(this.transitions, []);
			assert.strictEqual(this.outcome, 'default');
		});

		test('download links, explicit targets, unrecognised paths and same-page hashes keep the browser default', async function(assert) {
			this.set('hashHere', `${window.location.pathname}${window.location.search}#part`);
			await render(hbs`
				<div {{modify-links}}>
					<a href="/app/file/1" download data-test-download>File</a>
					<a href="/api/v1/file/1" data-test-api>API</a>
					<a href="/elsewhere" data-test-unknown>Elsewhere</a>
					<a href={{this.hashHere}} data-test-hash>Part</a>
				</div>
			`);
			let late = document.createElement('a');
			late.setAttribute('href', '/app/user/1');
			late.setAttribute('target', 'other');
			late.setAttribute('data-test-target', '');
			this.element.querySelector('div').appendChild(late);

			for (let selector of ['[data-test-download]', '[data-test-api]', '[data-test-unknown]', '[data-test-hash]', '[data-test-target]']) {
				this.outcome = null;
				await click(selector);
				assert.strictEqual(this.outcome, 'default', `${selector} is left to the browser`);
			}
			assert.deepEqual(this.transitions, [], 'nothing was routed');
		});

		test('a link added after render is routed, and an external one gets the new-tab attributes', async function(assert) {
			await render(hbs`<div {{modify-links}} data-test-host></div>`);
			let host = this.element.querySelector('[data-test-host]');
			host.innerHTML = '<a href="/app/user/7" data-test-internal>Jane</a><a href="https://example.com" data-test-external>Out</a>';

			await click('[data-test-internal]');
			assert.deepEqual(this.transitions, ['/app/user/7'], 'the new internal link is routed');

			this.outcome = null;
			await click('[data-test-external]');
			assert.dom('[data-test-external]').hasAttribute('target', '_blank');
			assert.dom('[data-test-external]').hasAttribute('rel', 'noopener noreferrer');
			assert.strictEqual(this.outcome, 'default');
		});

		test('the listener is removed on teardown', async function(assert) {
			this.set('show', true);
			await render(hbs`{{#if this.show}}<div {{modify-links}} data-test-host><a href="/app/user/1">Jane</a></div>{{/if}}`);
			let host = this.element.querySelector('[data-test-host]');
			this.set('show', false);
			await settled();
			document.body.appendChild(host);
			try {
				host.querySelector('a').click();
			} finally {
				host.remove();
			}
			assert.deepEqual(this.transitions, [], 'a removed element no longer routes');
		});

		test('the attributes are set again when the content argument changes', async function(assert) {
			this.set('html', '<a href="/app/user/1">Jane</a>');
			await render(hbs`<div {{modify-links this.html}}>{{sanitize-html this.html}}</div>`);
			this.set('html', '<a href="https://example.com">Out</a>');
			await settled();
			assert.dom('a[href="https://example.com"]').hasAttribute('target', '_blank');
		});
	});
});
