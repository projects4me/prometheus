import { click, getContext, settled, waitFor } from '@ember/test-helpers';
import steps from '../steps';

export const when = function () {
    return [
        {
            'User clicks the add button of the calendar day $day': (assert) => async function (day) {
                let button = document.querySelector(`[data-test-calendar-add="${day}"]`);
                assert.ok(button, `add button of ${day}`);
                await click(button);
                await waitFor('dialog.app-ui-modal[open]');
            }
        },
        {
            'The calendar switches to the phone layout': (assert) => async function () {
                getContext().owner.lookup('service:viewport').isPhone = true;
                await settled();
                assert.dom('[data-test-calendar-agenda]').exists();
            }
        },
    ];
};

export const then = function () {
    return [
        {
            'The calendar issue "$subject" starts and ends on $day': (assert) => async function (subject, day) {
                await settled();
                let issue = server.schema.issues.findBy({ subject });
                assert.ok(issue, `issue ${subject} was created`);
                assert.strictEqual(String(issue.startDate).slice(0, 10), day, 'starts on the day');
                assert.strictEqual(String(issue.endDate).slice(0, 10), day, 'ends on the day');
            }
        },
        {
            'The agenda lists the issue "$subject"': (assert) => async function (subject) {
                await settled();
                let titles = [...document.querySelectorAll('[data-test-calendar-agenda-title]')].map((title) => title.textContent);
                assert.ok(titles.some((title) => title.includes(subject)), `the agenda lists ${subject}`);
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
