import { click, fillIn } from '@ember/test-helpers';
import { Response } from 'miragejs';
import steps from '../steps';

export const given = function () {
    return [
        {
            "Gaia refuses changes to the doc with \"$message\"": (assert) => async function (message) {
                server.patch('/doc/:id', () => new Response(403, {}, { error: [{ title: 'Forbidden', detail: message }] }));
                assert.ok(true, 'Gaia refuses changes to the doc');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the Page settings": (assert) => async function () {
                await click('[data-test-docs-page-actions]');
                assert.dom('[data-test-docs-settings-modal]').exists();
            }
        },
        {
            "User sets the doc title to \"$title\"": (assert) => async function (title) {
                await fillIn('[data-test-docs-settings-modal] [data-field="docs-settings-title"] input', title);
                assert.ok(true, `title set to ${title}`);
            }
        },
        {
            "User switches the doc lock": (assert) => async function () {
                await click('[data-test-docs-settings-lock] input');
                assert.ok(true, 'lock switched');
            }
        },
        {
            "User saves the Page settings": (assert) => async function () {
                await click('[data-test-docs-settings-modal] [data-btn="save"]');
                assert.ok(true, 'Page settings saved');
            }
        },
        {
            "User cancels the Page settings": (assert) => async function () {
                await click('[data-test-docs-settings-modal] [data-btn="cancel"]');
                assert.ok(true, 'Page settings cancelled');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The doc page shows the lock as unlocked": (assert) => async function () {
                assert.dom('[data-test-docs-lock="unlocked"]').exists();
            }
        },
        {
            "The Page settings are closed": (assert) => async function () {
                assert.dom('[data-test-docs-settings-modal]').doesNotExist();
            }
        },
        {
            "The Page settings show the error \"$message\"": (assert) => async function (message) {
                assert.dom('[data-test-docs-settings-error]').hasText(message);
                assert.dom('[data-test-docs-settings-modal]').exists();
            }
        },
        {
            "The Page settings show the title \"$title\" and the doc unlocked": (assert) => async function (title) {
                assert.dom('[data-test-docs-settings-modal] [data-field="docs-settings-title"] input').hasValue(title);
                assert.dom('[data-test-docs-settings-lock] input').isNotChecked();
            }
        },
        {
            "The doc page has no Page actions": (assert) => async function () {
                assert.dom('[data-test-docs-toolbar]').exists();
                assert.dom('[data-test-docs-page-actions]').doesNotExist();
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
