import { click, currentURL, fillIn, focus, settled, waitUntil } from '@ember/test-helpers';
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
            'User types "$text" in the calendar search bar and presses Enter': () => async function (text) {
                await focus(INPUT);
                await fillIn(INPUT, text);
                let before = currentURL();
                await runSearch(INPUT);
                await waitUntil(() => currentURL() !== before, { timeout: 3000 });
                await settled();
            }
        },
    ];
};

export const then = function () {
    return [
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
            'The calendar shows the empty note': (assert) => async function () {
                assert.dom('[data-test-calendar-empty]').exists();
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
