/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { blur, click, fillIn, focus, render, settled, waitFor } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import { Response } from 'miragejs';
import { waitForModalClosed } from 'prometheus/tests/acceptance/steps/common-steps/modal-steps';

const DIALOG = '[data-test-workspace-create-dialog]';
const NAME_INPUT = `${DIALOG} [data-field="workspace.name"] input`;
const NAME_MSG = `${DIALOG} [data-field="workspace.name"] [data-field-text="message"]`;
const SHORT_CODE_INPUT = `${DIALOG} [data-field="workspace.shortCode"] input`;
const SHORT_CODE_MSG = `${DIALOG} [data-field="workspace.shortCode"] [data-field-text="message"]`;
const DESCRIPTION_INPUT = `${DIALOG} [data-field="workspace.description"] textarea`;
const MANAGER_TRIGGER = `${DIALOG} [data-field="workspace.managerId"] .ember-power-select-trigger`;
const CONFIRM_BTN = `${DIALOG} [data-btn="confirm-create-workspace"]`;
const CANCEL_BTN = `${DIALOG} [data-btn="cancel"]`;
const TRIGGER_BTN = '[data-test-open-create-workspace]';

module('Integration | Component | workspace/create-dialog', function (hooks) {
    setupRenderingTest(hooks);
    setupMirage(hooks);

    hooks.beforeEach(function () {
        this.owner.register(
            'service:acl',
            class extends Service {
                checkAccess() {
                    return true;
                }
            }
        );

        this.server.create('user', { id: '1', name: 'Hammad Hassan' });
        this.server.create('user', { id: '2', name: 'Ada Lovelace' });

        this.created = [];
        this.closed = 0;
        this.set('show', false);
        this.set('usersList', [
            { label: 'Hammad Hassan', value: '1' },
            { label: 'Ada Lovelace', value: '2' }
        ]);
        this.set('open', () => {
            this.set('show', true);
        });
        this.set('onCreated', (workspace) => {
            this.created.push(workspace);
        });
        this.set('onClose', () => {
            this.closed++;
            this.set('show', false);
        });
    });

    const renderHost = () =>
        render(hbs`
            <button type="button" data-test-open-create-workspace {{on "click" this.open}}>New workspace</button>
            {{#if this.show}}
              <Workspace::CreateDialog
                @usersList={{this.usersList}}
                @onCreated={{this.onCreated}}
                @onClose={{this.onClose}}
              />
            {{/if}}
        `);

    const openDialog = async () => {
        await focus(TRIGGER_BTN);
        await click(TRIGGER_BTN);
    };

    test('creates a workspace in Mirage, calls @onCreated, and moves focus on open and close', async function (assert) {
        await renderHost();
        await openDialog();

        assert.dom(`${DIALOG} .app-ui-modal__title`).hasText('New workspace');
        assert.dom(CANCEL_BTN).hasText('Cancel');
        assert.dom(CONFIRM_BTN).hasText('Create workspace');
        assert.strictEqual(
            document.activeElement,
            document.querySelector(NAME_INPUT),
            'focus moves to Name on open'
        );

        await fillIn(NAME_INPUT, 'Agent platform');
        await fillIn(SHORT_CODE_INPUT, 'agents');
        await fillIn(DESCRIPTION_INPUT, 'Talos, Nestor and the agent runtime');
        await click(MANAGER_TRIGGER);
        let option = [...document.querySelectorAll(`${DIALOG} .ember-power-select-option`)].find((el) =>
            el.textContent.includes('Hammad Hassan')
        );
        assert.ok(option, 'manager option renders inside the open modal dialog');
        await click(option);

        assert.dom(`${DIALOG} [data-field="workspace.shortCode"] .field-text__count`).hasText('6/10');

        await click(CONFIRM_BTN);
        await waitForModalClosed(DIALOG);

        assert.strictEqual(this.closed, 1, '@onClose called once after save');
        let stored = this.server.schema.workspaces.findBy({ shortCode: 'agents' });
        assert.ok(stored, 'workspace was created in Mirage');
        assert.strictEqual(stored.name, 'Agent platform');
        assert.strictEqual(stored.description, 'Talos, Nestor and the agent runtime');
        assert.strictEqual(String(stored.managerId), '1');

        assert.strictEqual(this.created.length, 1, '@onCreated was called once');
        assert.strictEqual(this.created[0].shortCode, 'agents');
        assert.false(this.created[0].isNew, 'saved workspace is no longer new');
        assert.strictEqual(
            document.activeElement,
            document.querySelector(TRIGGER_BTN),
            'focus returns to the trigger button on close'
        );
    });

    test('validates on blur, live on change, rejects whitespace-only input, and focuses the first invalid field on submit', async function (assert) {
        await renderHost();
        await openDialog();

        await blur(NAME_INPUT);
        assert.dom(NAME_MSG).hasText('This field is required', 'shows required error on blur');
        assert.dom(NAME_INPUT).hasAttribute('aria-invalid', 'true', 'marks Name invalid after blur');

        await fillIn(NAME_INPUT, 'Engineering');
        assert.dom(NAME_INPUT).hasAttribute('aria-invalid', 'false', 'clears validation error live as user types');

        await fillIn(NAME_INPUT, '   ');
        assert.dom(NAME_MSG).hasText('This field is required', 're-validates live on change and rejects whitespace-only input');

        await fillIn(NAME_INPUT, '');
        await click(CONFIRM_BTN);

        assert.dom(`${DIALOG}[open]`).exists('dialog stays open');
        assert.dom(NAME_MSG).hasText('This field is required');
        assert.dom(SHORT_CODE_MSG).hasText('This field is required');
        assert.strictEqual(
            document.activeElement,
            document.querySelector(NAME_INPUT),
            'focus moves to the first invalid field (Name)'
        );
        assert.strictEqual(this.server.schema.workspaces.all().length, 0, 'no workspace created');
        assert.strictEqual(this.created.length, 0, '@onCreated not called');

        await fillIn(NAME_INPUT, 'Engineering');
        assert.dom(NAME_INPUT).hasAttribute('aria-invalid', 'false', 'name becomes valid before resubmitting');

        await click(CONFIRM_BTN);

        assert.dom(`${DIALOG}[open]`).exists('dialog stays open with empty short code');
        assert.dom(SHORT_CODE_MSG).hasText('This field is required');
        assert.strictEqual(
            document.activeElement,
            document.querySelector(SHORT_CODE_INPUT),
            'focus moves to Short code when only Short code is invalid'
        );
        assert.strictEqual(this.server.schema.workspaces.all().length, 0, 'still no workspace created');
    });

    test('shows 422, 403 and 500 errors in the dialog, keeps typed input, trims values, and succeeds on retry', async function (assert) {
        this.server.create('workspace', { name: 'Existing', shortCode: 'ENG' });

        await renderHost();
        await openDialog();

        await fillIn(NAME_INPUT, 'Other');
        await fillIn(SHORT_CODE_INPUT, 'ENG');
        await fillIn(DESCRIPTION_INPUT, 'Typed description');
        await click(CONFIRM_BTN);

        assert.dom(`${DIALOG}[open]`).exists('dialog stays open after Gaia 422 refusal');
        assert.dom('[data-test-create-workspace-error]').includesText('The short code is already in use');
        assert.dom(NAME_INPUT).hasValue('Other');
        assert.dom(SHORT_CODE_INPUT).hasValue('ENG');
        assert.dom(DESCRIPTION_INPUT).hasValue('Typed description');
        assert.strictEqual(this.created.length, 0, '@onCreated not called');

        this.server.post(
            '/workspace',
            () => new Response(403, {}, { status: 'ERROR', error: 'You do not have permission to create a workspace' })
        );
        await fillIn(SHORT_CODE_INPUT, 'OTHER');
        await click(CONFIRM_BTN);

        assert.dom(`${DIALOG}[open]`).exists('dialog stays open after 403 permission refusal');
        assert
            .dom('[data-test-create-workspace-error]')
            .includesText('You do not have permission to create a workspace');
        assert.dom(NAME_INPUT).hasValue('Other');
        assert.dom(SHORT_CODE_INPUT).hasValue('OTHER');
        assert.strictEqual(this.created.length, 0, '@onCreated not called after 403');

        this.server.post('/workspace', () => new Response(500, {}, {}));
        await click(CONFIRM_BTN);

        assert.dom(`${DIALOG}[open]`).exists('dialog stays open after generic server failure');
        assert.dom('[data-test-create-workspace-error]').includesText('The workspace could not be saved');
        assert.dom(NAME_INPUT).hasValue('Other');
        assert.dom(SHORT_CODE_INPUT).hasValue('OTHER');
        assert.dom(DESCRIPTION_INPUT).hasValue('Typed description');
        assert.strictEqual(this.created.length, 0, '@onCreated still not called');

        this.server.post('/workspace', (schema, request) => {
            let attrs = JSON.parse(request.requestBody).data.attributes;
            return schema.workspaces.create(attrs);
        });
        await fillIn(NAME_INPUT, '  Other  ');
        await fillIn(SHORT_CODE_INPUT, '  OTHER  ');
        await click(CONFIRM_BTN);
        await waitForModalClosed(DIALOG);

        assert.strictEqual(this.closed, 1, 'dialog closed after retry succeeded');
        let retried = this.server.schema.workspaces.findBy({ shortCode: 'OTHER' });
        assert.ok(retried, 'retry created the workspace in Mirage');
        assert.strictEqual(retried.name, 'Other', 'leading and trailing whitespace trimmed from Name');
        assert.strictEqual(retried.shortCode, 'OTHER', 'leading and trailing whitespace trimmed from Short code');
        assert.strictEqual(retried.description, 'Typed description', 'description preserved across retries');
        assert.strictEqual(this.created.length, 1, '@onCreated called once on successful retry');
    });

    test('disables fields and ignores a second submit while pending, and closes even if @onCreated rejects', async function (assert) {
        let release;
        let postCount = 0;
        this.server.post('/workspace', (schema, request) => {
            postCount++;
            let attrs = JSON.parse(request.requestBody).data.attributes;
            return new Promise((resolve) => {
                release = () => resolve(schema.workspaces.create(attrs));
            });
        });

        this.set('onCreated', async (workspace) => {
            this.created.push(workspace);
            throw new Error('caller refresh failed');
        });

        await renderHost();
        await openDialog();

        await fillIn(NAME_INPUT, 'Pending workspace');
        await fillIn(SHORT_CODE_INPUT, 'PND');

        let confirmButton = document.querySelector(CONFIRM_BTN);
        confirmButton.click();
        confirmButton.click();

        try {
            await waitFor(`${DIALOG}[aria-busy="true"]`);
            assert.dom(CONFIRM_BTN).isDisabled('confirm button is disabled while saving');
            assert.dom(NAME_INPUT).isDisabled('name input is disabled while saving');
            assert.dom(SHORT_CODE_INPUT).isDisabled('short code input is disabled while saving');
            assert.dom(DESCRIPTION_INPUT).isDisabled('description textarea is disabled while saving');
            assert.strictEqual(postCount, 1, 'only one POST request was sent');
        } finally {
            release?.();
        }
        await waitForModalClosed(DIALOG);

        assert.strictEqual(this.closed, 1, 'dialog still closes after save succeeds even if @onCreated rejects');
        assert.strictEqual(postCount, 1, 'still only one POST request after settling');
        assert.strictEqual(this.created.length, 1, '@onCreated called once');
    });

    test('Cancel, Esc, and direct unmount roll back the new record and return focus to the trigger', async function (assert) {
        let store = this.owner.lookup('service:store');
        await renderHost();

        await openDialog();
        await fillIn(NAME_INPUT, 'Unsaved cancel');
        await fillIn(SHORT_CODE_INPUT, 'CNL');
        let cancelDraft = store.peekAll('workspace').find((record) => record.isNew);
        assert.ok(cancelDraft, 'draft workspace exists in store before Cancel');

        await click(CANCEL_BTN);
        await waitForModalClosed(DIALOG);

        assert.strictEqual(this.closed, 1, '@onClose called after Cancel');
        assert.true(cancelDraft.isDeleted, 'Cancel rolled back the new record');
        assert.strictEqual(store.peekAll('workspace').length, 0, 'store has no leftover draft after Cancel');
        assert.strictEqual(
            document.activeElement,
            document.querySelector(TRIGGER_BTN),
            'focus returned to trigger after Cancel'
        );

        await openDialog();
        await fillIn(NAME_INPUT, 'Unsaved esc');
        await fillIn(SHORT_CODE_INPUT, 'ESC');
        let escDraft = store.peekAll('workspace').find((record) => record.isNew);
        assert.ok(escDraft, 'draft workspace exists in store before Esc');

        let dialogElement = document.querySelector(DIALOG);
        let cancelEvent = new Event('cancel', { cancelable: true });
        dialogElement.dispatchEvent(cancelEvent);
        await waitForModalClosed(DIALOG);

        assert.strictEqual(this.closed, 2, '@onClose called after Esc');
        assert.true(cancelEvent.defaultPrevented, 'Esc went through modal cancel handler');
        assert.true(escDraft.isDeleted, 'Esc rolled back the new record');
        assert.strictEqual(store.peekAll('workspace').length, 0, 'store has no leftover draft after Esc');
        assert.strictEqual(
            document.activeElement,
            document.querySelector(TRIGGER_BTN),
            'focus returned to trigger after Esc'
        );

        await openDialog();
        await fillIn(NAME_INPUT, 'Unsaved unmount');
        await fillIn(SHORT_CODE_INPUT, 'UNM');
        let unmountDraft = store.peekAll('workspace').find((record) => record.isNew);
        assert.ok(unmountDraft, 'draft exists before direct unmount');

        this.set('show', false);
        await waitForModalClosed(DIALOG);

        assert.true(unmountDraft.isDeleted, 'direct unmount rolls back the idle draft');
        assert.strictEqual(store.peekAll('workspace').length, 0, 'store has no leftover draft after direct unmount');
    });

    test('direct unmount while a save is pending does not throw and cleans up if the save later rejects', async function (assert) {
        let rejectSave;
        this.server.post('/workspace', () => {
            return new Promise((resolve) => {
                rejectSave = () => resolve(new Response(500, {}, {}));
            });
        });

        let store = this.owner.lookup('service:store');
        await renderHost();
        await openDialog();

        await fillIn(NAME_INPUT, 'Mid-flight unmount');
        await fillIn(SHORT_CODE_INPUT, 'MFL');
        let draft = store.peekAll('workspace').find((record) => record.isNew);
        assert.ok(draft, 'draft exists before submit');

        let confirmButton = document.querySelector(CONFIRM_BTN);
        confirmButton.click();
        try {
            await waitFor(`${DIALOG}[aria-busy="true"]`);

            this.set('show', false);
            await waitForModalClosed(DIALOG);
            assert.strictEqual(this.closed, 0, 'direct unmount did not invoke @onClose');
        } finally {
            rejectSave?.();
        }

        await settled();

        assert.true(draft.isDeleted, 'rejected in-flight draft is rolled back after unmount');
        assert.strictEqual(store.peekAll('workspace').length, 0, 'store has no leaked draft after late rejection');
    });
});
