import { click, settled, waitUntil } from '@ember/test-helpers';
import steps from '../steps';

export const given = function () {
    return [
        {
            "User asks to restore the version": (assert) => async function () {
                await click('[data-test-docs-version-restore]');
                assert.dom('[data-test-confirm-prompt]').exists();
            }
        },
        {
            "The restore confirmation says \"$text\"": (assert) => async function (text) {
                assert.ok(document.querySelector('[data-test-confirm-prompt]').textContent.includes(text));
            }
        },
        {
            "User cancels the restore": (assert) => async function () {
                await click('[data-test-confirm-prompt] [data-btn="cancel"]');
                await waitUntil(() => !document.querySelector('[data-test-confirm-prompt]'), { timeout: 2000 }).catch(() => {});
                assert.dom('[data-test-confirm-prompt]').doesNotExist();
            }
        },
        {
            "User confirms the restore": (assert) => async function () {
                await click('[data-test-confirm-prompt] [data-btn="save"]');
                assert.ok(true, 'User confirmed');
            }
        },
        {
            "The collab connection was not asked to restore": (assert) => async function () {
                let collab = this.owner.lookup('service:doc-collab');
                assert.strictEqual(collab.sent.filter((message) => message.type === 'restore').length, 0);
            }
        },
        {
            "The collab connection was asked to restore that version": (assert, ctx) => async function () {
                let collab = this.owner.lookup('service:doc-collab');
                let sent = collab.sent.filter((message) => message.type === 'restore');
                assert.strictEqual(sent.length, 1);
                assert.strictEqual(sent[0].versionId, String(ctx.get('currentVersion').id));
            }
        },
        {
            "The server restores and the content becomes \"$html\"": (assert, ctx) => async function (html) {
                server.schema.doccontents.findBy({ docId: String(ctx.get('currentDoc').id) }).update({ html });
                this.owner.lookup('service:doc-collab').answerRestore({ versionId: '999' });
                await settled();
                assert.ok(true, 'the server restored');
            }
        },
        {
            "The server refuses to restore with \"$code\"": (assert) => async function (code) {
                this.owner.lookup('service:doc-collab').answerRestore({ code });
                await settled();
                assert.ok(true, 'the server refused');
            }
        },
        {
            "Another user restores a version and the content becomes \"$html\"": (assert, ctx) => async function (html) {
                server.schema.doccontents.findBy({ docId: String(ctx.get('currentDoc').id) }).update({ html });
                this.owner.lookup('service:doc-collab').deliver({ type: 'restored', by: '987654' });
                await settled();
                assert.ok(true, 'another user restored');
            }
        },
        {
            "A toast says \"$text\"": (assert) => async function (text) {
                assert.ok([...document.querySelectorAll('[data-test-toast-text]')].some((el) => el.textContent.includes(text)));
            }
        },
        {
            "The doc body reads \"$text\"": (assert) => async function (text) {
                assert.dom('[data-test-docs-body]').hasText(text);
            }
        },
        {
            "The restore error says \"$text\"": (assert) => async function (text) {
                assert.dom('[data-test-docs-restore-error]').hasText(text);
            }
        },
        {
            "The Restore this version button is hidden": (assert) => async function () {
                assert.dom('[data-test-docs-version-banner]').exists();
                assert.dom('[data-test-docs-version-restore]').doesNotExist();
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
