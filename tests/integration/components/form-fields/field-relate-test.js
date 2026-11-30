/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, waitFor } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import AclStub from '../../stub-services/acl-stub';
import { chooseOption, openSelect, placeholderSelector, selectedItemSelector, selectOptions } from 'prometheus/tests/helpers/select';

module('Integration | Component | field-relate', function (hooks) {
    setupRenderingTest(hooks);

    let relatedFields = [
        {
            name: "issue",
            type: "relate-issue",
            options: [
                {
                    name: "Task board Issue",
                    number: "3199"
                },
                {
                    name: "Upgrade Testing",
                    number: "3200"
                }
            ],
            selected: {
                name: "Upgrade Testing",
                number: "3200"
            },
            selector: "span.relate-issue",
            expectedValue: "#3200 - Upgrade Testing"
        },
        {
            name: "issuepriority",
            type: "relate-issuepriority",
            options: [
                {
                    label: "Low",
                    value: "Low"
                },
                {
                    label: "Medium",
                    value: "Medium"
                }
            ],
            selected: {
                label: "Low",
                value: "Low"
            },
            selector: "span.relate-issuepriority",
            expectedValue: "Low"
        },
        {
            name: "simple",
            type: "relate-simple",
            options: [
                {
                    label: "Value1"
                },
                {
                    label: "Value2"
                }
            ],
            selected: {
                label: "Value2"
            },
            selector: "span.relate-simple",
            expectedValue: "Value2"
        },
        {
            name: "user",
            type: "relate-user",
            options: [
                {
                    label: "Hammad Hassan"
                },
                {
                    label: "Rana Nouman"
                }
            ],
            selected: {
                label: "Hammad Hassan"
            },
            selector: "span.relate-user span.username",
            expectedValue: "Hammad Hassan"
        }
    ];

    relatedFields.forEach((relatedField) => {
        test(`it renders component of type relate ${relatedField.name}`, async function (assert) {
            this.owner.register('service:acl', AclStub);
            this.set('options', relatedField.options);
            this.set('onchange', () => true);
            this.set('selected', relatedField.selected);
            this.set('relateType', `relate-${relatedField.name}`);

            await render(hbs`
                <FormFields::FieldRelate
                    @onchange={{this.onchange}}
                    @options={{this.options}}
                    @selected={{this.selected}}
                    @relateType={{this.relateType}}
                />
            `);

            assert.dom(`${selectedItemSelector('')} > ${relatedField.selector}`).hasText(`${relatedField.expectedValue}`)

        });
    });

    test('it renders the component by given placeholder and label', async function (assert) {
        this.owner.register('service:acl', AclStub);
        let onchange = () => true;
        this.set('onchange', onchange);

        await render(hbs`
            <FormFields::FieldRelate
                @placeholder="Issue Status"
                @label="Issue Status"
                @onchange={{this.onchange}}
            />
        `);

        assert.dom(placeholderSelector()).hasText('Issue Status', 'placeholder matched');
        assert.dom('.field-select__label').hasText('Issue Status', 'label matched');
    });

    test('inside an open modal the list is drawn in the dialog, can be picked, and the invalid state shows', async function (assert) {
        this.owner.register('service:acl', AclStub);
        this.set('options', [{ label: 'Low', value: 'Low' }, { label: 'High', value: 'High' }]);
        this.set('selected', null);
        this.set('change', (option) => this.set('selected', option));
        this.set('noop', () => {});

        await render(hbs`
            <AppUi::Modal @title="global.form.close" @closeLabel="global.form.close" @onClose={{this.noop}}>
                <div data-test-wrap>
                    <FormFields::FieldRelate
                        @data-field="priority"
                        @label="Priority"
                        @relateType="relate-issuepriority"
                        @options={{this.options}}
                        @selected={{this.selected}}
                        @onchange={{this.change}}
                    />
                </div>
            </AppUi::Modal>
        `);
        await waitFor('dialog.app-ui-modal[open]');

        await openSelect('[data-test-wrap]');
        assert.ok(selectOptions().every((option) => option.closest('dialog.app-ui-modal[open]')), 'the list is inside the open dialog');
        await chooseOption('[data-test-wrap]', 'High');
        assert.strictEqual(this.selected.value, 'High');
        assert.dom('.field-select [data-field-select="message"]').exists('the message line is always there');
    });
});
