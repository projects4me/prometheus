import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';

module('Integration | Component | form-fields/field-switch', function (hooks) {
    setupRenderingTest(hooks);

    test('it renders', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('testFunction', () => true);

        await render(hbs`
            <FormFields::FieldSwitch
                @callBack={{this.testFunction}}
            />
        `);

        assert.dom('input[type="checkbox"]').exists();
    });

    test('without @label the switch is its own label, as before', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('checked', false);
        this.set('toggle', (event) => this.set('checked', event.target.checked));

        await render(hbs`
            <FormFields::FieldSwitch
                @callBack={{this.toggle}}
                @checkedValue={{this.checked}}
                data-test-plain-switch
            />
        `);

        assert.dom('label[data-test-plain-switch] input[data-input-type="switch"]').exists();
        await click('[data-test-plain-switch] .field-switch__track');
        assert.true(this.checked, 'clicking the track toggles the switch');
    });

    test('with @label it names the switch and shows the info icon', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('checked', false);
        this.set('toggle', (event) => this.set('checked', event.target.checked));

        await render(hbs`
            <FormFields::FieldSwitch
                @label="AI for all projects"
                @info="Makes the agent the AI agent of every project"
                @checkedValue={{this.checked}}
                @callBack={{this.toggle}}
                data-test-switch
            />
        `);

        let inputId = this.element.querySelector('[data-test-switch] input').id;
        assert.dom(`label[for="${inputId}"]`).hasText('AI for all projects', 'the label names the switch');
        assert.dom('[data-test-field-switch-info]').hasAttribute('aria-label', 'Makes the agent the AI agent of every project');

        await click(`label[for="${inputId}"]`);
        assert.true(this.checked, 'a click on the label toggles the switch');
        assert.dom('[data-test-switch] input').isChecked();
    });

    test('with @label and no @info the label is tied to the switch', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('testFunction', () => true);

        await render(hbs`
            <FormFields::FieldSwitch @label="Active" @checkedValue={{true}} @callBack={{this.testFunction}} data-test-switch />
        `);

        let inputId = this.element.querySelector('[data-test-switch] input').id;
        assert.dom('[data-test-switch] input').isChecked();
        assert.dom(`label[for="${inputId}"]`).hasText('Active');
    });
});
