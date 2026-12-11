import wideTestContainer from '../../../helpers/wide-test-container';
import { click, currentURL, getContext, visit } from '@ember/test-helpers';
import steps from '../steps';

const BROWSER = '[data-idea-browser]';
const STRIP = '[data-test-split-strip="list"]';

/**
 * The key of the remembered split view layout of the ideas route
 */
function layoutKey() {
    return Object.keys(localStorage).find(key => key.endsWith(':app.project.idea'));
}

/**
 * Forgets the remembered split view layout of the ideas route
 */
function clearLayout() {
    let key = layoutKey();
    if (key) {
        localStorage.removeItem(key);
    }
}


function findIdea(title) {
    return [...document.querySelectorAll(`${BROWSER} a[data-idea]`)]
        .find(item => item.querySelector('[data-idea-title]').textContent.trim() === title);
}

function listedTitles() {
    return [...document.querySelectorAll(`${BROWSER} a[data-idea] [data-idea-title]`)]
        .map(title => title.textContent.trim());
}

export const given = function () {
    return [
        {
            "The project has $count generated open ideas": (assert, ctx) => async function (count) {
                let project = ctx.get('currentProject');
                for (let i = 1; i <= Number(count); i++) {
                    server.create('idea', {
                        projectId: project.id,
                        title: `Generated idea ${String(i).padStart(2, '0')}`,
                        status: 'open',
                        dateModified: `2026-10-${String(i).padStart(2, '0')} 10:00:00`
                    });
                }
                assert.ok(true, `${count} ideas exist`);
            }
        },
        {
            "The project has $count generated open ideas alternating between creators $first and $second": (assert, ctx) => async function (count, first, second) {
                let project = ctx.get('currentProject');
                for (let i = 1; i <= Number(count); i++) {
                    server.create('idea', {
                        projectId: project.id,
                        title: `Generated idea ${String(i).padStart(2, '0')}`,
                        status: 'open',
                        createdUser: i % 2 ? first : second,
                        dateModified: `2026-10-${String(i).padStart(2, '0')} 10:00:00`
                    });
                }
                assert.ok(true, `${count} ideas exist`);
            }
        },
        {
            "The ideas of the project are\n$table": (assert, ctx) => async function (table) {
                let project = ctx.get('currentProject');
                table.forEach(row => {
                    server.create('idea', {
                        projectId: project.id,
                        title: row.title,
                        status: row.status,
                        dateModified: row.dateModified
                    });
                });
                assert.ok(true, `${table.length} ideas exist`);
            }
        },
        {
            "The collapsed state of the idea browser is cleared": (assert) => async function () {
                clearLayout();
                assert.ok(true, 'The stored state is cleared');
            }
        },
        {
            "The plans of the idea $title are\n$table":(assert, ctx) => async function (title, table) {
                let idea = server.schema.ideas.findBy({ title });
                table.forEach(row => {
                    server.create('ideaplan', { ideaId: idea.id, version: Number(row.version), status: row.status });
                });
                assert.ok(true, `${table.length} plans exist for ${title}`);
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "The plan version $version of the idea $title is now $status": (assert) => async function (version, title, status) {
                let idea = server.schema.ideas.findBy({ title });
                let plan = server.schema.ideaplans.findBy({ ideaId: idea.id, version: Number(version) });
                plan.update({ status });
                assert.ok(true, `plan ${version} of ${title} is now ${status}`);
            }
        },
        {
            "User opens the ideas of the project": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                wideTestContainer();
                await visit(`/app/project/${project.shortCode}/idea`);
                assert.ok(true, 'User opens the ideas of the project');
            }
        },
        {
            "User opens the ideas of the project on a phone": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                let viewport = getContext().owner.lookup('service:viewport');
                viewport.isPhone = true;
                viewport.isTablet = true;
                // The viewport service makes the route a phone's, but the split view measures #ember-testing: an earlier
                // scenario can leave it narrow enough to fold the list into a strip a frame after the visit settles
                wideTestContainer();
                await visit(`/app/project/${project.shortCode}/idea`);
                assert.ok(true, 'User opens the ideas of the project on a phone');
            }
        },
        {
            "User opens the board of the project": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                await visit(`/app/project/${project.shortCode}/board`);
                assert.ok(true, 'User opens the board of the project');
            }
        },
        {
            "User clicks the New idea button": (assert) => async function () {
                await click('[data-new-idea]');
                assert.ok(true, 'User clicks the New idea button');
            }
        },
        {
            "User clicks the Ideas entry in the sidebar": (assert) => async function () {
                await click('.app-ui-nav-bar [data-navigation-module="Idea"] > a');
                assert.ok(true, 'User clicks the Ideas entry in the sidebar');
            }
        },
        {
            "User taps the idea $title in the list": (assert) => async function (title) {
                let idea = server.schema.ideas.findBy({ title });
                await click(`${BROWSER} [data-idea="${idea.id}"]`);
                assert.ok(true, `User taps the idea ${title}`);
            }
        },
        {
            "User taps the back button of the idea pane": (assert) => async function () {
                await click('[data-test-split-back="chat"]');
                assert.ok(true, 'User taps the back button of the idea pane');
            }
        },
        {
            "User clicks the archived footer link": (assert) => async function () {
                await click(`${BROWSER} [data-toggle-archived]`);
                assert.ok(true, 'User clicks the archived footer link');
            }
        },
        {
            "User collapses the idea browser": (assert) => async function () {
                await click('[data-test-split-collapse="list"]');
                assert.ok(true, 'User collapses the idea browser');
            }
        },
        {
            "User expands the idea browser": (assert) => async function () {
                await click(STRIP);
                assert.ok(true, 'User expands the idea browser');
            }
        },
        {
            "User selects the idea $title in the browser": (assert) => async function (title) {
                await click(findIdea(title));
                assert.ok(true, `User selects the idea ${title}`);
            }
        },
        {
            "User reloads the page": (assert) => async function () {
                wideTestContainer();
                await visit(currentURL());
                assert.ok(true, 'User reloads the page');
            }
        },
        {
            "User opens the ideas of the project with $params": (assert, ctx) => async function (params) {
                let project = ctx.get('currentProject');
                wideTestContainer();
                await visit(`/app/project/${project.shortCode}/idea?${params}`);
                assert.ok(true, `User opens the ideas of the project with ${params}`);
            }
        },
        {
            "The idea list fails to load": (assert, ctx) => async function () {
                ctx.set('ideaListFails', true);
                assert.ok(true, 'the idea list requests fail');
            }
        },
        {
            "The idea list loads again": (assert, ctx) => async function () {
                ctx.set('ideaListFails', false);
                assert.ok(true, 'the idea list requests succeed');
            }
        },
        {
            "User marks the open idea page": (assert) => async function () {
                let page = document.querySelector('.idea-page');
                assert.ok(page, 'an idea page is open');
                page.dataset.testMarker = 'kept';
            }
        },
        {
            "User sorts the idea browser by $key": (assert) => async function (key) {
                await click(`${BROWSER} .quick-list__toolbar-sort .app-ui-dropdown__trigger`);
                await click(`${BROWSER} [data-test-sort-option="${key}"]`);
                assert.ok(true, `User sorts the idea browser by ${key}`);
            }
        },
        {
            "User groups the idea browser by $key": (assert) => async function (key) {
                await click(`${BROWSER} .quick-list__toolbar-group .app-ui-dropdown__trigger`);
                await click(`${BROWSER} [data-test-group-option="${key}"]`);
                assert.ok(true, `User groups the idea browser by ${key}`);
            }
        },
        {
            "User retries the idea list": (assert) => async function () {
                await click(`${BROWSER} [data-test-error-state-retry]`);
                assert.ok(true, 'User retries the idea list');
            }
        },
        {
            "User notes the idea browser address": (assert, ctx) => async function () {
                ctx.set('notedIdeaUrl', currentURL());
                assert.ok(true, `noted ${currentURL()}`);
            }
        },
        {
            "User goes back to the noted idea browser address": (assert, ctx) => async function () {
                // the test location has no history, so back is the transition to the earlier URL it makes
                wideTestContainer();
                await visit(ctx.get('notedIdeaUrl'));
                assert.ok(true, `back to ${ctx.get('notedIdeaUrl')}`);
            }
        }
    ];
};

/**
 * The requests of the idea list itself, not the count queries (which load no relations)
 *
 * @param {Object} ctx
 * @returns {Array}
 */
function listRequests(ctx) {
    return (ctx.get('ideaRequests') || []).filter(params => params.rels !== 'none');
}

export const then = function () {
    return [
        {
            "The idea list request sent $name as $value": (assert, ctx) => async function (name, value) {
                let last = listRequests(ctx).pop();
                assert.equal(last?.[name], value, `the list request sent ${name}=${last?.[name]}`);
            }
        },
        {
            "The idea list was requested for the open ideas only": (assert, ctx) => async function () {
                let last = listRequests(ctx).pop();
                assert.ok(last?.query.includes('(Idea.status : open)'), `sent ${last?.query}`);
            }
        },
        {
            "The idea list was requested for every status": (assert, ctx) => async function () {
                let last = listRequests(ctx).pop();
                assert.notOk(last?.query.includes('Idea.status'), `sent ${last?.query}`);
            }
        },
        {
            "The sidebar shows the Idea entry": (assert) => async function () {
                assert.dom('.app-ui-nav-bar [data-navigation-module="Idea"]').exists();
            }
        },
        {
            "The ideas page is open": (assert, ctx) => async function () {
                let project = ctx.get('currentProject');
                assert.ok(currentURL().toLowerCase().startsWith(`/app/project/${project.shortCode.toLowerCase()}/idea`), `ideas route is open: ${currentURL()}`);
            }
        },
        {
            "The Ideas sidebar entry has no submenu": (assert) => async function () {
                assert.dom('.app-ui-nav-bar [data-navigation-module="Idea"] ul').doesNotExist();
            }
        },
        {
            "The sidebar does not show the Idea entry": (assert) => async function () {
                assert.dom('.app-ui-nav-bar [data-navigation-module="Idea"]').doesNotExist();
            }
        },
        {
            "The idea browser lists the ideas $titles": (assert) => async function (titles) {
                assert.deepEqual(listedTitles(), titles.split(',').map(title => title.trim()));
            }
        },
        {
            "The idea browser lists $count ideas": (assert) => async function (count) {
                assert.equal(listedTitles().length, Number(count));
            }
        },
        {
            "User opens the next page of the idea browser": (assert) => async function () {
                await click(`${BROWSER} [data-test-pager-next]`);
                assert.ok(true, 'the next page is requested');
            }
        },
        {
            "The idea browser pagination reads $text": (assert) => async function (text) {
                assert.dom(`${BROWSER} [data-test-pager-range]`).hasText(text);
            }
        },
        {
            "The next page button of the idea browser is $state": (assert) => async function (state) {
                let next = `${BROWSER} [data-test-pager-next]`;
                state === 'enabled' ? assert.dom(next).isNotDisabled() : assert.dom(next).isDisabled();
            }
        },
        {
            "The idea $title is labelled $label": (assert) => async function (title, label) {
                assert.equal(findIdea(title).querySelector('[data-idea-status]').textContent.trim(), label);
            }
        },
        {
            "The idea $title is highlighted in the browser": (assert) => async function (title) {
                assert.dom(`${BROWSER} .quick-list-item.is-active`).exists({ count: 1 });
                assert.ok(findIdea(title).classList.contains('is-active'), `${title} is highlighted`);
            }
        },
        {
            "The archived footer link reads $text": (assert) => async function (text) {
                assert.dom(`${BROWSER} [data-toggle-archived]`).hasText(text);
            }
        },
        {
            "The idea browser opens on the new idea form": (assert) => async function () {
                assert.ok(/\/idea\/create$/.test(currentURL()), `on the new idea page: ${currentURL()}`);
                assert.dom('[data-idea-main]').exists();
                assert.dom('[data-idea-empty]').doesNotExist();
                assert.dom(`${BROWSER} li`).exists();
            }
        },
        {
            "The New idea button is shown disabled": (assert) => async function () {
                assert.dom('button.app-ui-button--primary[data-new-idea]').isDisabled();
            }
        },
        {
            "The New idea button is shown as a button": (assert) => async function () {
                assert.dom('button.app-ui-button--primary[data-new-idea]').exists();
                assert.dom('[data-new-idea]').isNotDisabled();
            }
        },
        {
            "The idea browser is hidden and the idea page spans the full width": (assert) => async function () {
                assert.dom(BROWSER).doesNotExist();
                assert.dom(STRIP).exists();
                assert.dom('[data-test-split-pane="chat"]').exists();
            }
        },
        {
            "The idea browser is shown beside the idea page": (assert) => async function () {
                assert.dom(BROWSER).exists();
                assert.dom(STRIP).doesNotExist();
            }
        },
        {
            "The collapsed state is remembered in the browser storage as $value": (assert) => async function (value) {
                let stored = JSON.parse(localStorage.getItem(layoutKey()));
                assert.equal(stored.collapsed.includes('list'), value === 'true');
            }
        },
        {
            "The stored idea browser state is reset": (assert) => async function () {
                clearLayout();
                assert.ok(true, 'The stored state is cleared');
            }
        },
        {
            "The idea browser stays on the ideas list": (assert) => async function () {
                assert.ok(/\/idea$/.test(currentURL()), `the url is the ideas index: ${currentURL()}`);
                assert.dom('[data-idea-empty]').exists();
            }
        },
        {
            "Phones show the idea pane with $title": (assert) => async function (title) {
                let idea = server.schema.ideas.findBy({ title });
                assert.ok(currentURL().includes(`/idea/${idea.id}`), `the url is the idea's page: ${currentURL()}`);
                assert.dom('[data-test-split-pane="chat"]').hasClass('is-active', 'phones show the idea pane');
                assert.dom('[data-test-split-pane="list"]').doesNotHaveClass('is-active', 'phones hide the list');
            }
        },
        {
            "Phones show the idea list": (assert) => async function () {
                assert.ok(/\/idea(\?|$)/.test(currentURL()), `the url is the ideas index: ${currentURL()}`);
                assert.dom('[data-test-split-pane="list"]').hasClass('is-active', 'phones show the list');
                assert.dom('[data-test-split-pane="chat"]').doesNotHaveClass('is-active', 'phones hide the idea pane');
            }
        },
        {
            "The ideas url keeps $param": (assert) => async function (param) {
                assert.ok(currentURL().includes(param), `the url keeps ${param}: ${currentURL()}`);
            }
        },
        {
            "The empty idea list offers New idea": (assert) => async function () {
                assert.dom('[data-test-quick-list-empty]').exists();
                assert.dom('[data-test-quick-list-empty] [data-test-empty-new-idea]').exists();
            }
        },
        {
            "The empty idea box is shown": (assert) => async function () {
                assert.dom('[data-idea-empty]').exists();
                assert.ok(document.querySelector('[data-test-split-pane="chat"] [data-idea-empty]'), 'it fills the main pane');
                assert.dom('[data-idea-empty-hint]').exists('the hint is shown');
                assert.dom('[data-idea-empty] a[href$="/idea/create"]').doesNotExist('the browser\'s New idea is the only start');
            }
        },
        {
            "The idea page columns are shown": (assert) => async function () {
                assert.ok(/\/idea\/\d+$/.test(currentURL()), `on an idea page: ${currentURL()}`);
                assert.dom('.idea-page[data-idea-view="discuss"] [data-idea-main]').exists();
                assert.dom('.idea-page [data-idea-side]').exists();
            }
        },
        {
            "The open idea page was not redrawn": (assert) => async function () {
                assert.dom('.idea-page[data-test-marker="kept"]').exists('the idea page beside the list stayed');
                assert.dom(`${BROWSER} [data-idea-search]`).exists('the search stayed');
            }
        },
        {
            "The idea browser shows the list error": (assert) => async function () {
                assert.dom(`${BROWSER} [data-test-quick-list-error]`).exists();
                assert.dom(`${BROWSER} a[data-idea]`).doesNotExist();
            }
        },
        {
            "The idea url has $param": (assert) => async function (param) {
                assert.ok(currentURL().includes(param), currentURL());
            }
        },
        {
            "The idea url has no $name": (assert) => async function (name) {
                assert.notOk(new RegExp(`[?&]${name}=`).test(currentURL()), currentURL());
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
