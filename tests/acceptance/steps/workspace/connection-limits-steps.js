import { click, fillIn } from '@ember/test-helpers';
import { Response } from 'miragejs';
import workspaceOverviewSteps from './workspace-overview-steps';

let box = (name) => `[data-test-connection-limits] [data-limit-row="${name}"]`;
let stored = (name) => server.schema.integrationconnections.find('1').limits?.[name];

export const given = function () {
    return [
        {
            "Connection 1 of workspace $code may override the limits\n$table": () => async function (code, table) {
                server.create('integrationconnector');
                let workspace = server.schema.workspaces.findBy({ shortCode: code });
                let limits = {};
                let effectiveLimits = {};
                table.forEach((row) => {
                    if (row.override) {
                        limits[row.name] = Number(row.override);
                    }
                    effectiveLimits[row.name] = { value: Number(row.value), source: row.source, unit: row.unit, default: Number(row.default), maximum: Number(row.maximum) };
                });
                server.create('integrationconnection', { workspaceId: String(workspace.id), name: 'Main GitHub', status: 'active', hookSet: true, limits, effectiveLimits });
            }
        },
        {
            "Gaia fails to save the connection": () => async function () {
                server.patch('/integrationconnection/:id', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User fills the connection limit $name with $value": () => async function (name, value) {
                await fillIn(`${box(name)} input`, value);
            }
        },
        {
            "User resets the connection limit $name": () => async function (name) {
                await click(`[data-btn="reset-limit-${name}"]`);
            }
        },
        {
            "User saves the connection limits": () => async function () {
                await click('[data-btn="save-connection-limits"]');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The connection limit $name shows override $override and in effect $value $unit from $source": (assert) => async function (name, override, value, unit, source) {
                assert.dom(`${box(name)} input`).hasValue(override === 'empty' ? '' : override);
                assert.dom(`${box(name)} [data-limit-effective]`).hasText(`${value} ${unit}`);
                assert.dom(`${box(name)} [data-limit-source]`).hasText(source);
            }
        },
        {
            "The connection limit $name is stored as $value": (assert) => async function (name, value) {
                assert.strictEqual(stored(name) === undefined || stored(name) === null ? 'empty' : String(stored(name)), value);
            }
        },
        {
            "The connection limit $name shows an error": (assert) => async function (name) {
                assert.dom(`${box(name)} .is-invalid`).exists();
            }
        },
        {
            "The connection limits show an error": (assert) => async function () {
                assert.dom('[data-test-limits-error]').exists();
            }
        },
        {
            "The connection limit $name keeps the typed value $value": (assert) => async function (name, value) {
                assert.dom(`${box(name)} input`).hasValue(value);
            }
        }
    ];
};

export default function (assert) {
    return workspaceOverviewSteps(assert);
}
