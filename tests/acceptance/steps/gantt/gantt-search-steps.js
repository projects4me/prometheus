import { click, currentURL, fillIn, focus, settled, waitUntil } from '@ember/test-helpers';
import steps from '../steps';
import { runSearch } from '../ez-search-run';
import { waitForModalClosed } from '../common-steps/modal-steps';

const BAR = '[data-gantt-search]';
const INPUT = `${BAR} [data-field="ez-search-input"] input, ${BAR} input[data-field="ez-search-input"]`;

async function type(text) {
    await focus(INPUT);
    await fillIn(INPUT, text);
    await settled();
}

/**
 * Presses Enter; the gantt reloads its milestones and then their issues in a chain, so wait for the
 * url to follow the query before settling.
 */
async function enter(expectUrlChange = true) {
    let before = currentURL();
    await runSearch(INPUT);
    if (expectUrlChange) {
        await waitUntil(() => currentURL() !== before, { timeout: 3000 });
    }
    await settled();
}

export const given = function () {
    return [
        {
            'The gantt requests are recorded': (assert, ctx) => async function () {
                ctx.set('ganttRequests', []);
                server.pretender.handledRequest = (verb, path) => {
                    ctx.set('ganttRequests', [...ctx.get('ganttRequests'), `${verb} ${path.split('?')[0]}`]);
                };
            }
        },
        {
            'The gantt saved search $name is $query': (assert, ctx) => async function (name, query) {
                let project = ctx.get('currentProject');
                server.create('savedsearch', { name, relatedTo: 'issue', searchquery: query, projectId: project.id });
                assert.ok(true, `saved search ${name} exists`);
            }
        },
    ];
};

export const when = function () {
    return [
        {
            'User collapses the first gantt milestone': () => async function () {
                await click('[data-test-gantt-grid] [data-test-gantt-milestone-toggle]');
            }
        },
        {
            'User types "$text" in the gantt search bar and presses Enter': (assert) => async function (text) {
                await type(text);
                await enter();
            }
        },
        {
            'User tries "$text" in the gantt search bar': (assert, ctx) => async function (text) {
                ctx.set('ganttRequestsBefore', (ctx.get('issueQueries') || []).length);
                await type(text);
                await enter(false);
            }
        },
        {
            'User clears the gantt search': (assert) => async function () {
                let before = currentURL();
                await click(`${BAR} [data-ez-search-clear]`);
                await waitUntil(() => currentURL() !== before, { timeout: 3000 });
                await settled();
            }
        },
        {
            'User saves the gantt search as $name': (assert) => async function (name) {
                await click(`${BAR} [data-ez-saved] button`);
                await click(`${BAR} [data-ez-save]`);
                assert.dom('[data-save-search-query]').includesText('Issue.subject');
                await fillIn('dialog.app-ui-modal input', name);
                await click('dialog.app-ui-modal [data-btn="save"]');
                await settled();
            }
        },
        {
            'User selects the gantt saved search': (assert) => async function () {
                await click(`${BAR} [data-ez-saved] button`);
                await click(`${BAR} [data-ez-saved-item]`);
                await settled();
            }
        },
    ];
};

export const then = function () {
    return [
        {
            'The gantt sent one milestones request, a bulk request for the lanes and one for the time logs and no issue or time log request': (assert, ctx) => async function () {
                let sent = ctx.get('ganttRequests') || [];
                let bulk = sent.findIndex((r) => r.startsWith('POST') && r.endsWith('/bulk'));
                // the gantt's milestones GET is the last one before its bulk; earlier ones belong to other screens
                let milestones = sent.slice(0, bulk).map((r, k) => (r.startsWith('GET') && r.endsWith('/milestone') ? k : -1)).filter((k) => k >= 0).pop();
                assert.ok(bulk > 0 && milestones !== undefined, sent.join(' | '));
                let gantt = sent.slice(milestones);
                assert.strictEqual(gantt.filter((r) => r.endsWith('/bulk')).length, 2, sent.join(' | '));
                assert.strictEqual(gantt.filter((r) => r.startsWith('GET') && r.endsWith('/issue')).length, 0, sent.join(' | '));
                assert.strictEqual(gantt.filter((r) => r.startsWith('GET') && r.endsWith('/timelog')).length, 0, sent.join(' | '));
            }
        },
        {
            'The gantt issues were requested with "$text" and the milestone and project': (assert, ctx) => async function (text) {
                let sent = ctx.get('issueQueries') || [];
                assert.ok(
                    sent.some(query => (query || '').includes(text) && query.includes('Issue.milestoneId') && query.includes('Issue.projectId')),
                    `sent ${sent.join(' | ')}`
                );
            }
        },
        {
            'The last gantt issue request has no search': (assert, ctx) => async function () {
                let last = ctx.get('lastIssueQuery') || '';
                assert.ok(last.includes('Issue.milestoneId'), last);
                assert.notOk(last.includes('Issue.subject'), last);
            }
        },
        {
            'The gantt url keeps the search': (assert) => async function () {
                assert.ok(currentURL().includes('query='), currentURL());
            }
        },
        {
            'The gantt saved search button shows $name': (assert) => async function (name) {
                assert.dom(`${BAR} [data-ez-saved-name]`).hasText(name);
            }
        },
        {
            'A gantt saved search $name of the issues was stored with "$text"': (assert, ctx) => async function (name, text) {
                let stored = server.db.savedsearches.where({ name });
                assert.strictEqual(stored.length, 1, `saved search ${name} stored`);
                assert.strictEqual(stored[0].relatedTo, 'issue');
                assert.strictEqual(String(stored[0].projectId), String(ctx.get('currentProject').id));
                assert.ok((stored[0].searchquery || '').includes(text), stored[0].searchquery);
            }
        },
        {
            'The gantt saved search list has $name': (assert) => async function (name) {
                await click(`${BAR} [data-ez-saved] button`);
                assert.dom(`${BAR} [data-ez-saved-item]`).exists({ count: 1 });
                assert.dom(`${BAR} [data-ez-saved-item]`).includesText(name);
            }
        },
        {
            'The gantt save dialog is closed': (assert) => async function () {
                await waitForModalClosed('dialog.app-ui-modal');
                assert.dom('dialog.app-ui-modal').doesNotExist();
            }
        },
        {
            'The gantt search shows an error': (assert) => async function () {
                assert.dom(`${BAR} [data-ez-error]`).exists();
            }
        },
        {
            'No new gantt issue request was made': (assert, ctx) => async function () {
                assert.strictEqual((ctx.get('issueQueries') || []).length, ctx.get('ganttRequestsBefore'));
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
