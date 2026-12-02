import { click } from '@ember/test-helpers';
import steps from '../steps';
import { waitForModalClosed } from '../common-steps/modal-steps';

const SHEET = '[data-test-issue-edit-sheet]';

/** The bar of the issue with this subject, found by its text. */
export function barOf(subject) {
    return [...document.querySelectorAll('[data-test-calendar-bar]')].find((bar) => bar.textContent.includes(subject));
}

export const given = function () {
    return [
        {
            'The calendar has the issue "$subject" on $start to $end': (assert, ctx) => async function (subject, start, end) {
                let project = ctx.get('currentProject');
                server.create('issue', { subject, projectId: project.id, startDate: start, endDate: end });
                assert.ok(true, `issue ${subject} exists`);
            }
        },
    ];
};

export const when = function () {
    return [
        {
            'User clicks the calendar issue "$subject"': (assert) => async function (subject) {
                let bar = barOf(subject);
                assert.ok(bar, `bar of ${subject}`);
                await click(bar);
            }
        },
        {
            'User shifts the calendar edit sheet by $days': () => async function (days) {
                await click(`[data-test-issue-edit-shift="${days}"]`);
            }
        },
        {
            'User saves the calendar edit sheet': () => async function () {
                await click(`${SHEET} [data-btn="save"]`);
            }
        },
        {
            'User cancels the calendar edit sheet': () => async function () {
                await click(`${SHEET} [data-btn="cancel"]`);
            }
        },
    ];
};

export const then = function () {
    return [
        {
            'The calendar edit sheet is open': (assert) => async function () {
                assert.dom(SHEET).exists();
            }
        },
        {
            'The calendar edit sheet is closed': (assert) => async function () {
                await waitForModalClosed(SHEET);
                assert.dom(SHEET).doesNotExist();
            }
        },
        {
            'The calendar issue "$subject" is on $day': (assert) => async function (subject, day) {
                let bar = barOf(subject);
                assert.ok(bar, `bar of ${subject}`);
                let week = bar.closest('[data-test-calendar-week]');
                let cells = [...week.querySelectorAll('[data-test-calendar-day]')];
                let column = cells.findIndex((cell) => cell.dataset.testCalendarDay === day) + 1;
                assert.ok(column > 0, `${day} is in the bar's week`);
                assert.strictEqual(Number(bar.dataset.testCalendarBarStart), column, `bar starts on ${day}`);
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
