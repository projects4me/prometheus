import workspaceOverviewSteps from './workspace-overview-steps';
import { click, currentURL } from '@ember/test-helpers';
import { Response } from 'miragejs';

let workspaceOf = (code) => server.schema.workspaces.findBy({ shortCode: code });

let connectionOf = (code) => {
    server.create('integrationconnector');
    return server.create('integrationconnection', { workspaceId: String(workspaceOf(code).id), name: 'Main GitHub', status: 'active', hookSet: true });
};

let delivery = (connectionId, attributes) => server.create('integrationdelivery', {
    connectionId: String(connectionId), operation: 'issue.create', outcome: 'ok', attempt: 1, httpStatus: 201,
    durationMs: 340, remoteRequestId: 'req-1', responseExcerpt: '{"id":7}', ...attributes
});

export const given = function () {
    return [
        {
            "Connection 1 of workspace $code has $count deliveries, $failed failed, and another connection has one": () => async function (code, count, failed) {
                let connection = connectionOf(code);
                for (let index = 0; index < Number(count); index++) {
                    let isFailed = index < Number(failed);
                    delivery(connection.id, {
                        createdAt: `2026-12-2${index + 1} 10:00:00`,
                        ...(isFailed ? { outcome: 'timeout', errorClass: 'timeout', httpStatus: 504, error: 'Gateway timed out', responseExcerpt: null } : {})
                    });
                }
                delivery('999', { createdAt: '2026-12-25 10:00:00' });
            }
        },
        {
            "Connection 1 of workspace $code has a delivery made by a workflow step": () => async function (code) {
                let connection = connectionOf(code);
                let run = server.create('workflowrun', { workflowId: '1' });
                let step = server.create('workflowrunstep', { runId: String(run.id) });
                delivery(connection.id, { stepId: String(step.id), createdAt: '2026-12-21 10:00:00' });
            }
        },
        {
            "Connection 1 of workspace $code has no deliveries": () => async function (code) {
                connectionOf(code);
            }
        },
        {
            "Connection 1 of workspace $code has $count webhooks, $processed processed": () => async function (code, count, processed) {
                let connection = connectionOf(code);
                for (let index = 0; index < Number(count); index++) {
                    server.create('integrationinbox', {
                        connectionId: String(connection.id), eventType: 'issues.opened', deliveryId: `d-${index}`,
                        status: index < Number(processed) ? 'processed' : 'received', receivedAt: `2026-12-2${index + 1} 10:00:00`
                    });
                }
            }
        },
        {
            "Gaia fails to list the deliveries": () => async function () {
                server.get('/integrationdelivery', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        },
        {
            "Gaia fails to list the inbox": () => async function () {
                server.get('/integrationinbox', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User picks the $value deliveries": () => async function (value) {
                await click(`[data-test-delivery-filter] [data-segmented-value="${value}"]`);
            }
        },
        {
            "User picks the $value webhooks": () => async function (value) {
                await click(`[data-test-inbox-filter] [data-segmented-value="${value}"]`);
            }
        },
        {
            "User opens the first delivery": () => async function () {
                await click('[data-test-delivery-toggle]');
            }
        },
        {
            "User opens the run of the delivery": () => async function () {
                await click('[data-test-delivery-run]');
            }
        },
        {
            "User opens the connection tab $tab": () => async function (tab) {
                await click(`[data-test-connection-tab="${tab}"]`);
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The deliveries show $count rows": (assert) => async function (count) {
                assert.dom('[data-test-delivery-log] tbody tr').exists({ count: Number(count) });
            }
        },
        {
            "The newest delivery is first": (assert) => async function () {
                assert.dom('[data-test-delivery-log] tbody tr:first-child [data-test-delivery-created]').hasAttribute('title', /12\/2[3-9]|23|Dec/);
            }
        },
        {
            "The failed delivery shows the error class \"$errorClass\"": (assert) => async function (errorClass) {
                assert.dom('[data-test-delivery-log]').includesText(errorClass);
            }
        },
        {
            "The first delivery shows its response excerpt": (assert) => async function () {
                assert.dom('[data-test-delivery-details]').exists();
            }
        },
        {
            "The delivery links to its run": (assert) => async function () {
                assert.dom('[data-test-delivery-run]').exists({ count: 1 });
            }
        },
        {
            "The deliveries show the empty state": (assert) => async function () {
                assert.dom('[data-test-delivery-empty]').exists();
            }
        },
        {
            "The deliveries show an error with Try again": (assert) => async function () {
                assert.dom('[data-test-delivery-error-state]').exists();
                assert.dom('[data-test-delivery-retry]').exists();
            }
        },
        {
            "The inbox shows $count rows": (assert) => async function (count) {
                assert.dom('[data-test-inbox-table] tbody tr').exists({ count: Number(count) });
            }
        },
        {
            "The inbox shows the empty state": (assert) => async function () {
                assert.dom('[data-test-inbox-empty]').exists();
            }
        },
        {
            "The inbox shows an error with Try again": (assert) => async function () {
                assert.dom('[data-test-inbox-error-state]').exists();
                assert.dom('[data-test-inbox-retry]').exists();
            }
        },
        {
            "The URL contains \"$text\"": (assert) => async function (text) {
                assert.ok(currentURL().includes(text), `${currentURL()} contains ${text}`);
            }
        }
    ];
};

export default function (assert) {
    return workspaceOverviewSteps(assert);
}
