import { click, fillIn, waitFor, waitUntil } from '@ember/test-helpers';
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
        },
        {
            "A calibration is done with $workers workers and $writes database writes per hour": (assert) => async function (workers, writes) {
                server.create('capacitycalibration', {
                    status: 'done',
                    dateCreated: '2026-12-01T10:00:00Z',
                    result: JSON.stringify({
                        lanes: { default: { workers: Number(workers), workerSecondsPerHour: 7200, jobOverheadMs: { p50: 12, p95: 30 } } },
                        dbWritesPerHour: Number(writes),
                        measuredAt: '2026-12-01T10:00:00Z'
                    })
                });
                assert.ok(true, 'The calibration exists');
            }
        },
        {
            "The next calibration is skipped": (assert) => async function () {
                server.calibrationOutcome = 'skipped';
                assert.ok(true, 'The next calibration is skipped');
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
            "User runs the calibration": (assert) => async function () {
                await click('[data-btn="run-calibration"]');
                await waitFor('[data-capacity-notice="running"]');
                await waitUntil(() => !document.querySelector('[data-capacity-notice="running"]'), { timeout: 15000 });
                assert.ok(true, 'User runs the calibration');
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
            "The server capacity box shows the empty state": (assert) => async function () {
                assert.dom('[data-capacity] [data-capacity-empty]').exists();
                assert.dom('[data-capacity-baseline]').doesNotExist();
            }
        },
        {
            "The server capacity box shows the lane $lane with $workers workers": (assert) => async function (lane, workers) {
                assert.dom(`[data-capacity-lane="${lane}"] [data-capacity-workers]`).hasText(workers);
                assert.dom(`[data-capacity-lane="${lane}"] [data-capacity-overhead]`).includesText('12');
                assert.dom(`[data-capacity-lane="${lane}"] [data-capacity-worker-seconds]`).hasText('7200');
                assert.dom('[data-capacity-date]').exists();
            }
        },
        {
            "The server capacity box shows $writes database writes per hour": (assert) => async function (writes) {
                assert.dom('[data-capacity-db-writes]').hasText(writes);
            }
        },
        {
            "The server capacity box says the calibration was skipped": (assert) => async function () {
                assert.dom('[data-capacity-notice="skipped"]').exists();
            }
        },
        {
            "The server capacity box is hidden": (assert) => async function () {
                assert.dom('[data-capacity]').doesNotExist();
                assert.dom('[data-limits-empty], [data-limits-area]').exists();
            }
        },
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
