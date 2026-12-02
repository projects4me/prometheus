import { click, currentURL, visit, waitUntil } from '@ember/test-helpers';
import steps from '../steps';

/** The month bars whose text has this subject. */
function barsOf(subject) {
    return [...document.querySelectorAll('[data-test-calendar-bar]')].filter((bar) => bar.textContent.includes(subject));
}

/** The project ids the calendar asked issues of, read from the range queries Mirage saw. */
function requestedProjectIds(ctx) {
    return (ctx.get('issueQueries') || [])
        .filter((query) => (query || '').includes('Issue.endDate'))
        .flatMap((query) => [...query.matchAll(/\(Issue\.projectId : (\d+)\)/g)].map((found) => found[1]));
}

export const given = function () {
    return [
        {
            'The workspace of Project $id has the project "$name" with code "$code"': (assert) => async function (id, name, code) {
                // Project 1 is created here when the scenario has none yet, so selecting it later finds it
                let current = server.schema.projects.find(id) ?? server.create('project');
                let workspaceId = current.workspaceId;
                if (!workspaceId) {
                    workspaceId = String(server.create('workspace', { name: 'Shared', shortCode: 'SHR' }).id);
                    current.update({ workspaceId });
                }
                server.create('project', { name, shortCode: code, workspaceId });
                assert.ok(true, `project ${code} in workspace ${workspaceId}`);
            }
        },
        {
            'The project "$code" has the issue "$subject" on $start to $end': (assert) => async function (code, subject, start, end) {
                let project = server.schema.projects.findBy({ shortCode: code });
                server.create('issue', { subject, projectId: project.id, startDate: start, endDate: end });
                assert.ok(true, `issue ${subject} in ${code}`);
            }
        },
    ];
};

export const when = function () {
    return [
        {
            'User ticks the shared calendar "$code"': () => async function (code) {
                await click(`[data-test-calendar-side-list] [data-test-calendar-shared-toggle="${code}"]`);
            }
        },
        {
            'User unticks the shared calendar "$code"': () => async function (code) {
                await click(`[data-test-calendar-side-list] [data-test-calendar-shared-toggle="${code}"]`);
            }
        },
        {
            'User reloads the calendar': () => async function () {
                await visit(currentURL());
            }
        },
        {
            'User clicks the shared calendar issue "$subject"': (assert) => async function (subject) {
                let [bar] = barsOf(subject);
                assert.ok(bar, `bar of ${subject}`);
                await click(bar);
                await waitUntil(() => currentURL().includes('/issue/'), { timeout: 3000 });
            }
        },
    ];
};

export const then = function () {
    return [
        {
            'The calendar shows the shared issue "$text"': (assert) => async function (text) {
                let [bar] = barsOf(text);
                assert.ok(bar, `a bar with ${text}`);
                assert.dom(bar).hasClass('app-ui-calendar-month__bar--shared');
            }
        },
        {
            'The calendar does not show "$subject"': (assert) => async function (subject) {
                assert.strictEqual(barsOf(subject).length, 0, `no bar with ${subject}`);
            }
        },
        {
            'No calendar issues were requested for "$code"': (assert, ctx) => async function (code) {
                let project = server.schema.projects.findBy({ shortCode: code });
                assert.notOk(requestedProjectIds(ctx).includes(String(project.id)), `no range query for ${code}`);
            }
        },
        {
            'The shared calendar "$code" shows an error': (assert) => async function (code) {
                assert.dom(`[data-test-calendar-side-list] [data-test-calendar-shared-error="${code}"]`).exists();
            }
        },
        {
            'The calendar is still shown': (assert) => async function () {
                assert.dom('[data-test-calendar-error]').doesNotExist();
                assert.dom('[data-test-calendar-month]').exists();
            }
        },
        {
            'The url is the issue page of project "$code"': (assert) => async function (code) {
                assert.ok(currentURL().includes(`/project/${code.toLowerCase()}/issue/`), currentURL());
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
