import workspaceOverviewSteps from './workspace-overview-steps';
import { click } from '@ember/test-helpers';
import { Response } from 'miragejs';

let workspaceOf = code => server.schema.workspaces.findBy({ shortCode: code });

export const given = function () {
    return [
        {
            "Workspace $code has $failed failed and $overdue overdue runs, and another workspace has one failed run": () => async function (code, failed, overdue) {
                let workspace = workspaceOf(code);
                let workflow = server.create('workflow', { name: 'Notify', workspaceId: String(workspace.id) });
                let make = (reason, i, workspaceId) => {
                    let run = server.create('workflowrun', { workflowId: String(workflow.id), entityType: 'Issue', entityId: String(100 + i), status: reason === 'failed' ? 'failed' : 'waiting' });
                    server.create('runattention', {
                        runId: String(run.id), workflowId: String(workflow.id), workspaceId: String(workspaceId), reason,
                        since: `2026-12-0${(i % 9) + 1} 10:00:00`, deadline: reason === 'overdue' ? '2026-12-01 09:00:00' : null
                    });
                };
                for (let i = 0; i < Number(failed); i++) { make('failed', i, workspace.id); }
                for (let i = 0; i < Number(overdue); i++) { make('overdue', i, workspace.id); }
                make('failed', 50, 'other');
            }
        },
        {
            "Gaia fails to list the stuck runs": () => async function () {
                server.get('/runattention', () => new Response(500, {}, { status: 'ERROR', messages: ['Down'] }));
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User picks the $view view of the stuck runs": () => async function (view) {
                await click(`[data-test-stuck-view] [data-segmented-value="${view}"]`);
            }
        },
        {
            "User opens the first stuck run": () => async function () {
                await click('[data-test-stuck-run]');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The stuck runs show $count rows": (assert) => async function (count) {
                assert.dom('[data-test-stuck-runs] tbody tr').exists({ count: Number(count) });
            }
        },
        {
            "The stuck runs show the empty state": (assert) => async function () {
                assert.dom('[data-test-stuck-empty]').exists();
            }
        },
        {
            "The stuck runs show an error with Try again": (assert) => async function () {
                assert.dom('[data-test-stuck-error]').exists();
                assert.dom('[data-test-stuck-retry]').exists();
            }
        },
        {
            "The stuck runs tab is listed": (assert) => async function () {
                assert.dom('[data-test-workspace-tabs] [data-tab="runs"]').exists();
            }
        },
        {
            "The stuck runs show a deadline on every row": (assert) => async function () {
                assert.dom('[data-test-stuck-deadline]').exists({ count: 2 });
            }
        }
    ];
};

export default function (assert) {
    return workspaceOverviewSteps(assert);
}
