import workspaceOverviewSteps from './workspace-overview-steps';
import { Response } from 'miragejs';

let workspaceOf = code => server.schema.workspaces.findBy({ shortCode: code });

export const given = function () {
    return [
        {
            "Workspace $code has connections in each status, and another workspace has one": () => async function (code) {
                let workspaceId = String(workspaceOf(code).id);
                server.create('integrationconnector', { key: 'github', name: 'GitHub', version: '1' });
                server.create('integrationconnection', { workspaceId, name: 'Active one', status: 'active' });
                server.create('integrationconnection', { workspaceId, name: 'Attention one', status: 'needs_attention', connectorKey: 'jira' });
                server.create('integrationconnection', { workspaceId, name: 'Paused one', status: 'paused' });
                server.create('integrationconnection', {
                    workspaceId, name: 'Disabled one', status: 'disabled', disabledReason: 'circuit',
                    circuitState: 'open', circuitRetryAt: '2030-01-01 10:00:00', failureStreak: 5
                });
                let otherWorkspace = server.create('workspace', { name: 'Other', shortCode: 'OTH' });
                server.create('integrationconnection', { workspaceId: otherWorkspace.id, name: 'Elsewhere' });
            }
        },
        {
            "Gaia fails to list the connections": () => async function () {
                server.get('/integrationconnection', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The Integrations tab is listed": (assert) => async function () {
                assert.dom('[data-test-workspace-tabs] [data-tab="integrations"]').exists();
            }
        },
        {
            "The Integrations tab is not listed": (assert) => async function () {
                assert.dom('[data-test-workspace-tabs] [data-tab="agents"]').exists();
                assert.dom('[data-test-workspace-tabs] [data-tab="integrations"]').doesNotExist();
            }
        },
        {
            "The connections show $count rows": (assert) => async function (count) {
                assert.dom('[data-test-integrations] tbody tr').exists({ count: Number(count) });
            }
        },
        {
            "The connections show the connector name \"$name\" and the unknown connector key \"$key\"": (assert) => async function (name, key) {
                let connectors = [...document.querySelectorAll('[data-test-connection-connector]')].map((node) => node.textContent.trim());
                assert.ok(connectors.some((text) => text.startsWith(name)), 'the catalog name shows');
                assert.ok(connectors.includes(key), 'the raw key shows for a connector outside the catalog');
            }
        },
        {
            "The connections show a health badge for each of active, needs_attention, paused and disabled": (assert) => async function () {
                ['active', 'needs_attention', 'paused', 'disabled'].forEach((status) => {
                    assert.dom(`[data-test-health-badge][data-status="${status}"]`).exists({ count: 1 });
                });
            }
        },
        {
            "The connections show an open circuit with a failure streak of $count": (assert) => async function (count) {
                assert.dom('[data-test-health-circuit-open]').exists({ count: 1 });
                let texts = [...document.querySelectorAll('[data-test-connection-circuit]')].map((cell) => cell.textContent);
                assert.ok(texts.some((text) => text.includes('Open')), 'one connection has an open circuit');
                assert.ok([...document.querySelectorAll('[data-test-connection-streak]')].some((node) => node.textContent.trim() === count));
            }
        },
        {
            "The connections show the empty state": (assert) => async function () {
                assert.dom('[data-test-integrations-empty]').exists();
            }
        },
        {
            "The connections show an error with Try again": (assert) => async function () {
                assert.dom('[data-test-integrations-error]').exists();
                assert.dom('[data-test-integrations-retry]').exists();
            }
        }
    ];
};

export default function (assert) {
    return workspaceOverviewSteps(assert);
}
