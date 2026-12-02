import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';

module('Integration | Component | app-ui/button', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders', async function (assert) {
        this.owner.register('service:acl', AclStub);
        
        await render(hbs`
            <AppUi::Button>
                template block text
            </AppUi::Button>
        `);

        assert.dom(this.element).hasText('template block text');
    });

    test('variant, size and flags become modifier classes', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('noop', () => {});

        await render(hbs`<AppUi::Button @variant="primary" @size="sm" @fullWidth={{true}} @iconOnly={{true}} @onClick={{this.noop}} data-test-b />`);

        assert.dom('[data-test-b]').hasClass('app-ui-button');
        assert.dom('[data-test-b]').hasClass('app-ui-button--primary');
        assert.dom('[data-test-b]').hasClass('app-ui-button--sm');
        assert.dom('[data-test-b]').hasClass('app-ui-button--block');
        assert.dom('[data-test-b]').hasClass('app-ui-button--icon-only');
    });

    test('without a variant the default applies and no size is added', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('noop', () => {});

        await render(hbs`<AppUi::Button class="extra" @onClick={{this.noop}} data-test-b />`);

        assert.strictEqual(this.element.querySelector('[data-test-b]').className, 'app-ui-button app-ui-button--default extra');
    });

    test('an explicit variant replaces the default instead of adding to it', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('noop', () => {});

        await render(hbs`<AppUi::Button @variant="primary" @onClick={{this.noop}} data-test-b />`);

        assert.strictEqual(this.element.querySelector('[data-test-b]').className, 'app-ui-button app-ui-button--primary');
    });

    test('it is busy and disabled while an async click runs', async function (assert) {
        this.owner.register('service:acl', AclStub);
        let finish;
        this.set('slow', () => new Promise(resolve => { finish = resolve; }));

        await render(hbs`<AppUi::Button @onClick={{this.slow}} data-test-b>Save</AppUi::Button>`);
        click('[data-test-b]');
        await new Promise(resolve => setTimeout(resolve, 0));

        assert.dom('[data-test-b]').hasClass('is-busy');
        assert.dom('[data-test-b]').hasAttribute('aria-busy', 'true');
        assert.dom('[data-test-b]').isDisabled();

        finish();
        await settled();

        assert.dom('[data-test-b]').doesNotHaveClass('is-busy');
        assert.dom('[data-test-b]').isNotDisabled();
    });

    test('disableOnSuccess keeps it disabled after success', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('ok', () => {});

        await render(hbs`<AppUi::Button @disableOnSuccess={{true}} @onClick={{this.ok}} data-test-b>Go</AppUi::Button>`);
        await click('[data-test-b]');

        assert.dom('[data-test-b]').isDisabled();
        assert.dom('[data-test-b]').doesNotHaveClass('is-busy');
    });
});
