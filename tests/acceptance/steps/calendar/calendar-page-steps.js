import { click, currentURL, fillIn, findAll, focus, settled, waitUntil } from '@ember/test-helpers';
import steps from '../steps';
import { runSearch } from '../ez-search-run';

const BAR = '[data-test-calendar-search]';
const INPUT = `${BAR} [data-field="ez-search-input"] input, ${BAR} input[data-field="ez-search-input"]`;

export const when = function () {
    return [
        {
            'User clicks the calendar next button': () => async function () {
                await click('[data-test-calendar-next]');
            }
        },
        {
            'User clicks the calendar previous button': () => async function () {
                await click('[data-test-calendar-previous]');
            }
        },
        {
            'User picks the calendar view $view': () => async function (view) {
                await click(`[data-test-calendar-view="${view}"]`);
            }
        },
        {
            'User opens the panel of the calendar day $date': () => async function (date) {
                await click(`[data-test-calendar-day="${date}"] [data-test-calendar-more]`);
            }
        },
        {
            'User follows the day panel link to the issue list': () => async function () {
                await click('[data-test-calendar-day-panel] [data-test-day-panel-open-all]');
                await waitUntil(() => currentURL().includes('/issue'), { timeout: 3000 });
                await settled();
            }
        },
        {
            'User clears the issue list search': () => async function () {
                await click('[data-ez-search-clear]');
            }
        },
        {
            'User types "$text" in the calendar search bar and presses Enter': () => async function (text) {
                await focus(INPUT);
                await fillIn(INPUT, text);
                let before = currentURL();
                await runSearch(INPUT);
                await waitUntil(() => currentURL() !== before, { timeout: 3000 });
                await settled();
            }
        },
        {
            'User steps the calendar day panel to the next day': () => async function () {
                await click('[data-test-day-panel-next]');
            }
        },
        {
            'User opens the first issue of the calendar day panel': () => async function () {
                await click('[data-test-day-panel-select]');
            }
        },
        {
            'User closes the calendar day panel': () => async function () {
                await click('[data-test-day-panel-close]');
            }
        },
    ];
};

export const then = function () {
    return [
        {
            'The calendar day panel is open on $date': (assert) => async function (date) {
                assert.dom(`[data-test-day-panel-date="${date}"]`).exists();
            }
        },
        {
            'The calendar day panel is closed': (assert) => async function () {
                assert.dom('[data-test-calendar-day-panel]').doesNotExist();
            }
        },
        {
            'The calendar url does not have "$text"': (assert) => async function (text) {
                assert.notOk(decodeURIComponent(currentURL()).includes(text), currentURL());
            }
        },
        {
            'The calendar title is "$title"': (assert) => async function (title) {
                assert.dom('[data-test-calendar-title]').hasText(title);
            }
        },
        {
            'The calendar url has "$text"': (assert) => async function (text) {
                assert.ok(decodeURIComponent(currentURL()).includes(text), currentURL());
            }
        },
        {
            'The calendar view $view is selected': (assert) => async function (view) {
                assert.dom(`[data-test-calendar-view="${view}"]`).hasAttribute('aria-pressed', 'true');
            }
        },
        {
            'The calendar shows the week grid': (assert) => async function () {
                assert.dom('[data-test-calendar-time-grid]').exists();
            }
        },
        {
            'The calendar issues were requested with "$text" and the range': (assert, ctx) => async function (text) {
                let sent = ctx.get('issueQueries') || [];
                assert.ok(
                    sent.some((query) => (query || '').includes(text) && query.includes('Issue.endDate') && query.includes('Issue.projectId')),
                    `sent ${sent.join(' | ')}`
                );
            }
        },
        {
            'The day panel link reads "$text"': (assert) => async function (text) {
                assert.dom('[data-test-calendar-day-panel] [data-test-day-panel-open-all]').hasText(text);
            }
        },
        {
            'The issue list shows $count issues': (assert) => async function (count) {
                assert.strictEqual(findAll('[data-test-issue-list-subject]').length, Number(count));
            }
        },
        {
            'The issue list search shows the day filter': (assert) => async function () {
                let text = document.querySelector('[data-ez-query-text]')?.textContent ?? '';
                assert.ok(text.includes('Issue.startDate') && text.includes('Issue.endDate'), `the search bar shows the day query: ${text}`);
            }
        },
        {
            'The issue list search is empty': (assert) => async function () {
                assert.strictEqual(document.querySelector('[data-ez-query-text]')?.textContent ?? '', '');
                assert.notOk(decodeURIComponent(currentURL()).includes('Issue.startDate'), currentURL());
            }
        },
        {
            'The "$hook" button is clickable below the app header': (assert) => async function (hook) {
                let button = document.querySelector(`[data-test-${hook}]`);
                assert.ok(button, `[data-test-${hook}] is on the page`);
                // The test runner scales #ember-testing, a containing block and stacking context of its own; the app
                // root is the body in production, so take that away while checking what the point hits.
                let roots = [document.querySelector('#ember-testing'), document.querySelector('#ember-testing-container')];
                roots.forEach((root) => assert.ok(root, 'the test runner root is on the page'));
                let saved = roots.map((root) => [root.style.cssText, root.scrollTop, root.scrollLeft]);
                let scroll = [window.scrollX, window.scrollY];
                try {
                    roots.forEach((root) => {
                        Object.assign(root.style, { transform: 'none', zoom: '1', position: 'static', zIndex: 'auto', overflow: 'visible' });
                    });
                    document.querySelector('.app-layouts-application-wrapper').scrollIntoView();
                    let rect = button.getBoundingClientRect();
                    let hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                    assert.ok(hit && button.contains(hit), `the button is hit, got ${hit && hit.outerHTML.slice(0, 120)}`);
                } finally {
                    roots.forEach((root, index) => {
                        [root.style.cssText, root.scrollTop, root.scrollLeft] = saved[index];
                    });
                    window.scrollTo(...scroll);
                }
            }
        },
        {
            'The calendar shows the empty note': (assert) => async function () {
                assert.dom('[data-test-calendar-empty]').exists();
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
