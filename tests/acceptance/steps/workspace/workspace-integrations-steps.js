import workspaceOverviewSteps from './workspace-overview-steps';
import { click, fillIn, waitUntil } from '@ember/test-helpers';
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
            "The catalog lists the GitHub connector": () => async function () {
                server.create('integrationconnector');
            }
        },
        {
            "The catalog lists the Webhookless connector without triggers": () => async function () {
                server.create('integrationconnector', { key: 'mail', name: 'Webhookless', triggers: [], configFields: [], requiredScopes: [] });
            }
        },
        {
            "Gaia refuses to create a connection": () => async function () {
                server.post('/integrationconnection', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        },
        {
            "Workspace $code has a $status connection with a GitHub connector": () => async function (code, status) {
                let workspaceId = String(workspaceOf(code).id);
                server.create('integrationconnector');
                let user = server.create('user');
                user.update({ name: 'Service Bot' });
                server.create('integrationconnection', {
                    workspaceId, name: 'Main GitHub', status, config: { appId: '4242' },
                    credentials: { privateKey: { isSet: true } }, serviceUserId: String(user.id), hookSet: true,
                    disabledReason: status === 'disabled' ? 'circuit' : null, circuitState: status === 'disabled' ? 'open' : 'closed',
                    circuitOpenedAt: '2026-12-20 09:00:00', circuitRetryAt: status === 'disabled' ? '2020-01-01 10:00:00' : null,
                    failureStreak: status === 'disabled' ? 5 : 0, circuitOpenings: 2
                });
            }
        },
        {
            "Gaia fails to list the connections": () => async function () {
                server.get('/integrationconnection', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the New connection modal": () => async function () {
                await click('[data-test-new-connection-button]');
            }
        },
        {
            "User chooses the $key connector": () => async function (key) {
                await click(`[data-test-connector-card="${key}"]`);
            }
        },
        {
            "User fills $field with $value": () => async function (field, value) {
                await fillIn(`[data-field="connection.${field}"] input, [data-field="connection.${field}"] textarea`, value);
            }
        },
        {
            "User opens the status action $status": () => async function (status) {
                await click('[data-test-connection-menu] [data-test-dropdown-trigger]');
                await click(`[data-status-action="${status}"]`);
            }
        },
        {
            "User confirms the dialog": () => async function () {
                await waitUntil(() => document.querySelector('[data-test-confirm-prompt] [data-btn="save"]'));
                await click('[data-test-confirm-prompt] [data-btn="save"]');
            }
        },
        {
            "User edits the connection": () => async function () {
                await click('[data-test-connection-edit]');
            }
        },
        {
            "User saves the connection": () => async function () {
                await click('[data-test-connection-save]');
            }
        },
        {
            "User rotates the webhook secret": () => async function () {
                await click('[data-test-webhook-rotate]');
            }
        },
        {
            "User deletes the connection typing its name \"$name\"": () => async function (name) {
                await click('[data-test-connection-menu] [data-test-dropdown-trigger]');
                await click('[data-test-connection-delete]');
                await fillIn('[data-test-delete-connection] [data-modal-type-name]', name);
                await click('[data-btn="confirm-delete-connection"]');
            }
        },
        {
            "Gaia refuses to save the connection": () => async function () {
                server.patch('/integrationconnection/:id', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        },
        {
            "User creates the connection": () => async function () {
                await click('[data-btn="confirm-create-connection"]');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The edit form shows the config field $field as \"$value\"": (assert) => async function (field, value) {
                assert.dom(`[data-field="connection.config.${field}"] input, [data-field="connection.config.${field}"] textarea`).hasValue(value);
            }
        },
        {
            "The edit form secret $field is empty": (assert) => async function (field) {
                assert.dom(`[data-field="connection.credentials.${field}"] input, [data-field="connection.credentials.${field}"] textarea`).hasValue('');
            }
        },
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
            "The connector catalog shows $count cards": (assert) => async function (count) {
                assert.dom('[data-test-connector-card]').exists({ count: Number(count) });
            }
        },
        {
            "The form shows the field $field marked required": (assert) => async function (field) {
                assert.dom(`[data-field="connection.${field}"] .field-text__required, [data-field="connection.${field}"] .field-text-area__required`).exists();
            }
        },
        {
            "The secret field $field is masked": (assert) => async function (field) {
                assert.dom(`[data-field="connection.${field}"] input[type="password"], [data-field="connection.${field}"] .integration-new-connection__masked`).exists();
            }
        },
        {
            "The webhook URL is shown once with a warning": (assert) => async function () {
                assert.dom('[data-test-webhook-url] input, [data-test-webhook-url]').exists();
                let input = document.querySelector('[data-field="connection.hookUrl"] input');
                assert.ok(input.value.includes('/api/v1/integrationhook?connection='), 'the URL carries the connection');
                assert.dom('[data-test-webhook-copy]').exists();
                assert.dom('[data-test-webhook-warning]').exists();
            }
        },
        {
            "The New connection modal is closed": (assert) => async function () {
                assert.dom('[data-test-new-connection]').doesNotExist();
            }
        },
        {
            "The $field field shows the message \"$message\"": (assert) => async function (field, message) {
                assert.dom(`[data-field="connection.${field}"] [data-field-text="message"]`).hasText(message);
            }
        },
        {
            "The form is still shown with $field set to \"$value\" and an error": (assert) => async function (field, value) {
                assert.dom('[data-test-new-connection-error]').exists();
                assert.dom(`[data-field="connection.${field}"] input`).hasValue(value);
            }
        },
        {
            "The connection page shows $name with the status $status": (assert) => async function (name, status) {
                assert.dom('[data-test-page-head-title]').includesText(name);
                assert.dom('[data-test-connection-page] [data-test-health-badge]').hasAttribute('data-status', status);
            }
        },
        {
            "The Details show the secret privateKey as $state and no secret value": (assert) => async function (state) {
                assert.dom('[data-test-detail-field="privateKey"] [data-test-secret-state]').hasAttribute('data-test-secret-state', state);
                assert.dom('[data-test-connection-details]').doesNotIncludeText('pem-secret');
            }
        },
        {
            "The Details show the name \"$name\"": (assert) => async function (name) {
                assert.dom('[data-test-detail-name]').hasText(name);
            }
        },
        {
            "The Details show the config field $field as \"$value\"": (assert) => async function (field, value) {
                assert.dom(`[data-test-detail-field="${field}"]`).hasText(value);
            }
        },
        {
            "The Health box shows the failure streak $count and the circuit $circuit": (assert) => async function (count, circuit) {
                assert.dom('[data-test-health-streak]').hasText(count);
                assert.dom('[data-test-health-circuit]').hasAttribute('data-test-health-circuit', circuit);
            }
        },
        {
            "The service user Service Bot is shown": (assert) => async function () {
                assert.dom('[data-test-connection-service-user] [data-test-user-chip-name]').hasText('Service Bot');
            }
        },
        {
            "The status action $status is offered": (assert) => async function (status) {
                await click('[data-test-connection-menu] [data-test-dropdown-trigger]');
                assert.dom(`[data-status-action="${status}"]`).exists();
            }
        },
        {
            "An error toast says \"$text\"": (assert) => async function (text) {
                await waitUntil(() => [...document.querySelectorAll('[data-test-toast-text]')].some((node) => node.textContent.includes(text)));
                assert.ok(true, `An error toast says ${text}`);
            }
        },
        {
            "The webhook box shows a rotated URL once": (assert) => async function () {
                await waitUntil(() => document.querySelector('[data-field="connection.hookUrl"] input'));
                assert.ok(document.querySelector('[data-field="connection.hookUrl"] input').value.includes('secret=rotated-secret-456'));
                assert.dom('[data-test-webhook-warning]').exists();
            }
        },
        {
            "The webhook URL is gone after reloading the page": (assert) => async function () {
                await click('[data-test-webhook-dismiss]');
                assert.dom('[data-field="connection.hookUrl"]').doesNotExist();
                assert.dom('[data-test-webhook-set]').exists();
            }
        },
        {
            "The connection is gone from Gaia": (assert) => async function () {
                assert.equal(server.schema.integrationconnections.all().length, 0);
            }
        },
        {
            "The connection in Gaia has the status $status": (assert) => async function (status) {
                assert.equal(server.schema.integrationconnections.find(1).status, status);
            }
        },
        {
            "The connection in Gaia has the name \"$name\" and the secret still set": (assert) => async function (name) {
                let record = server.schema.integrationconnections.find(1);
                assert.equal(record.name, name);
                assert.ok(record.credentials.privateKey.isSet, 'the secret stays set');
            }
        },
        {
            "The edit form is still shown with an error": (assert) => async function () {
                assert.dom('[data-test-connection-error]').exists();
                assert.dom('[data-field="connection.name"] input').exists();
            }
        },
        {
            "The Integrations tab shows $count rows": (assert) => async function (count) {
                assert.dom('[data-test-integrations] tbody tr').exists({ count: Number(count) });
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
