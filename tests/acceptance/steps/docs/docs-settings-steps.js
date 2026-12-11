import { click, fillIn, currentRouteName, waitFor, waitUntil } from '@ember/test-helpers';
import { Response } from 'miragejs';
import steps from '../steps';

export const given = function () {
    return [
        {
            "User_1 paused unprompted suggestions on that doc": (assert, ctx) => async function () {
                server.create('docaioptout', { docId: String(ctx.get('currentDoc').id), projectId: String(ctx.get('currentDoc').projectId), userId: String(ctx.get('currentUser').id) });
                assert.ok(true, 'opt-out row created');
            }
        },
        {
            "Gaia refuses the pause with 422 \"$message\"": (assert) => async function (message) {
                server.post('/docaioptout', () => new Response(422, {}, { status: 'ERROR', messages: [message] }));
                assert.ok(true, 'Gaia refuses the pause');
            }
        },
        {
            "Gaia refuses to resume with 403 \"$message\"": (assert) => async function (message) {
                server.delete('/docaioptout/:id', () => new Response(403, {}, { error: [{ title: 'Forbidden', detail: message }] }));
                assert.ok(true, 'Gaia refuses to resume');
            }
        },
        {
            "Gaia fails to load the pause setting": (assert) => async function () {
                let failed = false;
                server.get('/docaioptout', () => {
                    if (!failed) {
                        failed = true;
                        return new Response(500, {}, { error: [{ title: 'Server error', detail: 'Down' }] });
                    }
                    return { data: [] };
                });
                assert.ok(true, 'the first load of the pause setting fails');
            }
        },
        {
            "Gaia refuses changes to the doc with \"$message\"": (assert) => async function (message) {
                server.patch('/doc/:id', () => new Response(403, {}, { error: [{ title: 'Forbidden', detail: message }] }));
                assert.ok(true, 'Gaia refuses changes to the doc');
            }
        },
        {
            "Gaia refuses to delete the doc with \"$message\"": (assert) => async function (message) {
                server.delete('/doc/:id', () => new Response(403, {}, { error: [{ title: 'Forbidden', detail: message }] }));
                assert.ok(true, 'Gaia refuses to delete the doc');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User switches the unprompted suggestions pause": (assert) => async function () {
                await click('[data-test-docs-settings-optout] input');
                assert.ok(true, 'pause switched');
            }
        },
        {
            "User retries loading the pause": (assert) => async function () {
                await click('[data-test-docs-settings-optout-retry]');
                assert.ok(true, 'retried');
            }
        },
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
            "User picks the AI mode \"$label\"": (assert) => async function (label) {
                await click('[data-field="docs-settings-ai-mode"] .ember-power-select-trigger');
                let option = [...document.querySelectorAll('.ember-power-select-option')].find((el) => el.textContent.includes(label));
                await click(option);
                assert.ok(true, `AI mode ${label} picked`);
            }
        },
        {
            "User saves the Page settings": (assert) => async function () {
                await click('[data-test-docs-settings-modal] [data-btn="save"]');
                assert.ok(true, 'Page settings saved');
            }
        },
        {
            "User deletes the doc and confirms": (assert) => async function () {
                await click('[data-test-docs-settings-modal] [data-btn="left"]');
                await click('[data-test-confirm-prompt] [data-btn="save"]');
                assert.ok(true, 'delete confirmed');
            }
        },
        {
            "User deletes the doc and cancels": (assert) => async function () {
                await click('[data-test-docs-settings-modal] [data-btn="left"]');
                await click('[data-test-confirm-prompt] [data-btn="cancel"]');
                await waitFor('[data-test-docs-settings-modal]');
                assert.ok(true, 'delete cancelled');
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
            "The unprompted suggestions pause is on": (assert) => async function () {
                assert.dom('[data-test-docs-settings-optout] input').isChecked();
            }
        },
        {
            "The unprompted suggestions pause is off": (assert) => async function () {
                assert.dom('[data-test-docs-settings-optout] input').isNotChecked();
            }
        },
        {
            "Gaia stores one opt-out row for the doc": (assert) => async function () {
                assert.strictEqual(server.schema.docaioptouts.all().length, 1);
            }
        },
        {
            "Gaia stores no opt-out row for the doc": (assert) => async function () {
                assert.strictEqual(server.schema.docaioptouts.all().length, 0);
            }
        },
        {
            "The Page settings show the pause note": (assert) => async function () {
                assert.dom('[data-test-docs-settings-optout-note]').includesText('Paused for you since');
            }
        },
        {
            "The Page settings show the pause error \"$message\"": (assert) => async function (message) {
                assert.dom('[data-test-docs-settings-optout-error]').hasText(message);
            }
        },
        {
            "The Page settings offer to retry loading the pause": (assert) => async function () {
                assert.dom('[data-test-docs-settings-optout-load-error]').exists();
                assert.dom('[data-test-docs-settings-optout-retry]').exists();
            }
        },
        {
            "The doc page shows the lock as unlocked": (assert) => async function () {
                assert.dom('[data-test-docs-lock="unlocked"]').exists();
            }
        },
        {
            "The Page settings are closed": (assert) => async function () {
                await waitUntil(() => !document.querySelector('[data-test-docs-settings-modal]'), { timeout: 2000 }).catch(() => {});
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
            "The Page settings are open": (assert) => async function () {
                assert.dom('[data-test-docs-settings-modal]').exists();
            }
        },
        {
            "The Page settings have no Delete button": (assert) => async function () {
                assert.dom('[data-test-docs-settings-modal]').exists();
                assert.dom('[data-test-docs-settings-modal] [data-btn="left"]').doesNotExist();
            }
        },
        {
            "The doc list no longer has \"$title\"": (assert) => async function (title) {
                let titles = [...document.querySelectorAll('[data-test-docs-pages] [data-test-docs-item-title]')].map((el) => el.textContent.trim());
                assert.notOk(titles.includes(title), 'the doc is not listed');
            }
        },
        {
            "The docs index is shown": (assert) => async function () {
                assert.strictEqual(currentRouteName(), 'app.project.docs.index');
            }
        },
        {
            "The Page settings show the title, the lock and the AI mode read-only": (assert) => async function () {
                assert.dom('[data-test-docs-settings-readonly="title"]').hasText('Title Release plan');
                assert.dom('[data-test-docs-settings-readonly="lock"]').hasText('No');
                assert.dom('[data-test-docs-settings-readonly="aiMode"]').hasText('When asked');
                assert.dom('[data-test-docs-settings-modal] input:not([data-input-type="switch"])').doesNotExist();
                assert.dom('[data-test-docs-settings-lock] input').doesNotExist();
            }
        },
        {
            "The Page settings have no Save button": (assert) => async function () {
                assert.dom('[data-test-docs-settings-modal] [data-btn="save"]').doesNotExist();
                assert.dom('[data-test-docs-settings-modal] [data-btn="cancel"]').hasText('Close');
            }
        },
        {
            "Gaia stored the AI mode \"$mode\" on the doc": (assert, ctx) => async function (mode) {
                assert.strictEqual(server.schema.docs.find(ctx.get('currentDoc').id).aiMode, mode);
            }
        },
        {
            "The Page settings show the AI mode \"$label\"": (assert) => async function (label) {
                assert.dom('[data-field="docs-settings-ai-mode"] .ember-power-select-selected-item').includesText(label);
            }
        },
        {
            "Ask Clio and Review are enabled": (assert) => async function () {
                assert.dom('[data-test-docs-ask-clio]').isNotDisabled();
                assert.dom('[data-test-docs-review]').isNotDisabled();
            }
        },
        {
            "Ask Clio and Review are disabled": (assert) => async function () {
                assert.dom('[data-test-docs-ask-clio]').isDisabled();
                assert.dom('[data-test-docs-review]').isDisabled();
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
