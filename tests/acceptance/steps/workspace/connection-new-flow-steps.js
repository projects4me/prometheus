import { click } from '@ember/test-helpers';
import workspaceOverviewSteps from './workspace-overview-steps';

export const given = function () {
    return [
        {
            "Connection 1 of workspace $code is $status and its connector declares $count triggers": () => async function (code, status, count) {
                let triggers = Array.from({ length: Number(count) }, (_, index) => ({ eventType: `event_${index}`, payloadSchema: {} }));
                server.create('integrationconnector', { triggers });
                let workspace = server.schema.workspaces.findBy({ shortCode: code });
                server.create('integrationconnection', { workspaceId: String(workspace.id), name: 'Main GitHub', status, hookSet: true });
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User clicks New flow on the connection page": () => async function () {
                await click('[data-test-connection-new-flow]');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The editor opens an integration flow with the steps $kinds": (assert) => async function (kinds) {
                assert.dom('[data-workflow-details] [data-field="workflow.kind"]').includesText('Integration flow');
                let nodes = [...document.querySelectorAll('[data-workflow-node]')].map(node => node.dataset.nodeKind);
                assert.deepEqual(nodes, kinds === 'none' ? [] : kinds.split(', '));
            }
        },
        {
            "The connection page has no New flow action": (assert) => async function () {
                assert.dom('[data-test-connection-page]').exists();
                assert.dom('[data-test-connection-new-flow]').doesNotExist();
            }
        }
    ];
};

export default function (assert) {
    return workspaceOverviewSteps(assert);
}
