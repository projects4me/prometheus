import { click, currentURL, fillIn, settled, waitUntil } from '@ember/test-helpers';
import steps from '../steps';
import { waitForModalClosed } from '../common-steps/modal-steps';

/** A Gaia timestamp (UTC) the given minutes ago */
function minutesAgo(minutes) {
    return new Date(Date.now() - minutes * 60000).toISOString().slice(0, 19).replace('T', ' ');
}

const MODAL = '[data-test-docs-name-version-modal]';

export const given = function () {
    return [
        {
            "The collab connection is connected": (assert) => async function () {
                let collab = this.owner.lookup('service:doc-collab');
                await waitUntil(() => collab.current);
                collab.simulateStatus('connected');
                await settled();
                assert.strictEqual(collab.status, 'connected', 'the collab connection is connected');
            }
        },
        {
            "The doc is open on the collab connection": (assert, ctx) => async function () {
                let collab = this.owner.lookup('service:doc-collab');
                assert.strictEqual(collab.docId, String(ctx.get('currentDoc').id));
            }
        },
        {
            "The server holds the connection read-only": (assert) => async function () {
                this.owner.lookup('service:doc-collab').deliver({ type: 'access', readOnly: true, reason: 'locked' });
                await settled();
                assert.ok(true, 'the connection is read-only');
            }
        },
        {
            "The Name this version button is hidden": (assert) => async function () {
                assert.dom('[data-test-docs-name-version]').doesNotExist();
            }
        },
        {
            "User opens Name this version": (assert) => async function () {
                await click('[data-test-docs-name-version]');
                assert.dom(MODAL).exists();
            }
        },
        {
            "User names the version \"$name\"": (assert) => async function (name) {
                await fillIn('[data-field="docs-name-version-name"] input', name);
                await click(`${MODAL} [data-btn="save"]`);
                assert.ok(true, 'User saved the name');
            }
        },
        {
            "The collab connection was asked to name the version \"$name\"": (assert) => async function (name) {
                let collab = this.owner.lookup('service:doc-collab');
                assert.deepEqual(collab.sent.filter((message) => message.type === 'version.name'), [{ type: 'version.name', name }]);
            }
        },
        {
            "The server names the version \"$name\"": (assert, ctx) => async function (name) {
                let version = server.create('docversion', { docId: String(ctx.get('currentDoc').id), kind: 'named', name, createdUserName: 'Jane Writer', dateCreated: minutesAgo(0) });
                this.owner.lookup('service:doc-collab').answerVersionName({ versionId: String(version.id) });
                await settled();
                assert.ok(true, 'the server named the version');
            }
        },
        {
            "The server refuses to name the version with \"$code\"": (assert) => async function (code) {
                this.owner.lookup('service:doc-collab').answerVersionName({ code });
                await settled();
                assert.ok(true, 'the server refused');
            }
        },
        {
            "The name modal is closed": (assert) => async function () {
                await waitForModalClosed(MODAL);
                assert.dom(MODAL).doesNotExist();
            }
        },
        {
            "The name modal says \"$text\"": (assert) => async function (text) {
                assert.dom(MODAL).exists();
                assert.dom('[data-test-docs-name-version-error]').hasText(text);
            }
        },
        {
            "A toast says the version is named": (assert) => async function () {
                assert.ok([...document.querySelectorAll('[data-test-toast-text]')].some((el) => el.textContent.includes('Version named.')));
            }
        },
        {
            "The version \"$name\" is listed and selected": (assert) => async function (name) {
                let entry = [...document.querySelectorAll('[data-test-docs-version]')].find((el) => el.textContent.includes(name));
                assert.ok(entry, `${name} is listed`);
                assert.ok(currentURL().includes('version='), 'the URL selects a version');
                assert.dom('[data-test-docs-version-banner]').exists();
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
