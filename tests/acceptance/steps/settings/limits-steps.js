import { click, fillIn } from '@ember/test-helpers';
import steps from '../steps';

const row = (name) => `[data-limit-row="${name}"]`;

export const given = function () {
    return [
        {
            "The limit settings are\n$table": (assert) => async function (table) {
                table.forEach((item) => {
                    server.create('setting', {
                        name: item.name,
                        groupName: 'limits',
                        settingValue: item.value || null,
                        limit: {
                            unit: item.unit,
                            default: Number(item.default),
                            maximum: Number(item.maximum),
                            overridableBy: item.overridableBy ? item.overridableBy.split(',') : [],
                            effective: Number(item.value || item.default)
                        }
                    });
                });
                assert.ok(true, 'The limit settings exist');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User fills the limit $name with $value": (assert) => async function (name, value) {
                await fillIn(`[data-field="limit.${name}"] input`, value);
                assert.ok(true, `User fills ${name} with ${value}`);
            }
        },
        {
            "User clears the limit $name": (assert) => async function (name) {
                await fillIn(`[data-field="limit.${name}"] input`, '');
                assert.ok(true, `User clears ${name}`);
            }
        },
        {
            "User saves the limits": (assert) => async function () {
                await click('[data-btn="save-limits"]');
                assert.ok(true, 'User saves the limits');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The limit $name is in the area $area": (assert) => async function (name, area) {
                assert.dom(`[data-limits-area="${area}"] ${row(name)}`).exists();
            }
        },
        {
            "The limit $name shows default $default and maximum $maximum": (assert) => async function (name, def, max) {
                assert.dom(`${row(name)} [data-limit-default]`).includesText(def);
                assert.dom(`${row(name)} [data-limit-maximum]`).includesText(max);
            }
        },
        {
            "The limit $name has an info icon": (assert) => async function (name) {
                assert.dom(`${row(name)} .field-text__info`).exists();
            }
        },
        {
            "The limit $name is stored as $value": (assert) => async function (name, value) {
                let setting = server.schema.settings.findBy({ name });
                assert.equal(setting.settingValue ?? '', value === 'empty' ? '' : value);
            }
        },
        {
            "The limit $name shows an error": (assert) => async function (name) {
                assert.dom(`${row(name)} [data-field-text="message"]`).includesText('maximum');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
