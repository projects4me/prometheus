import { triggerEvent } from '@ember/test-helpers';
import { Response } from 'miragejs';
import steps from '../steps';
import { barOf } from './calendar-edit-sheet-steps';

/** The middle of an element, in viewport coordinates, with the pointer fields of a mouse. */
function pointerAt(element) {
    let rect = element.getBoundingClientRect();
    return { button: 0, pointerId: 1, pointerType: 'mouse', clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}

export const given = function () {
    return [
        {
            'Gaia refuses to save issues': (assert) => async function () {
                server.patch('/issue/:id', () => new Response(422, {}, { status: 'ERROR', messages: ['Not saved'] }));
                assert.ok(true, 'Gaia refuses');
            }
        },
    ];
};

export const when = function () {
    return [
        {
            // The press is on the middle of the bar's first day cell: the scaled test container can draw a bar off its cells
            'User drags the calendar issue "$subject" to $day': (assert) => async function (subject, day) {
                let bar = barOf(subject);
                assert.ok(bar, `bar of ${subject}`);
                let cells = bar.closest('[data-test-calendar-week]').querySelectorAll('[data-test-calendar-day]');
                let from = pointerAt(cells[Number(bar.dataset.testCalendarBarStart) - 1]);
                let to = pointerAt(document.querySelector(`[data-test-calendar-day="${day}"]`));
                await triggerEvent(bar, 'pointerdown', from);
                await triggerEvent(bar, 'pointermove', { ...from, clientX: from.clientX + 8 });
                await triggerEvent(bar, 'pointermove', to);
                await triggerEvent(bar, 'pointerup', to);
            }
        },
    ];
};

export const then = function () {
    return [
        {
            'The calendar issue "$subject" spans $days days': (assert) => async function (subject, days) {
                assert.strictEqual(Number(barOf(subject)?.dataset.testCalendarBarSpan), Number(days));
            }
        },
        {
            'The issue "$subject" is saved from $start to $end': (assert) => async function (subject, start, end) {
                let issue = server.schema.issues.findBy({ subject });
                assert.deepEqual([issue.startDate, issue.endDate], [start, end]);
            }
        },
        {
            'The calendar shows a "$kind" toast': (assert) => async function (kind) {
                // Toasts render outside the test root, so search the whole document
                assert.dom(`[data-test-toast="${kind}"]`, document).exists();
            }
        },
    ];
};

export default function (assert) {
    return steps(assert);
}
