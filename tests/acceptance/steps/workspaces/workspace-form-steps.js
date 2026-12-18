import { click, fillIn, triggerEvent } from '@ember/test-helpers';
import steps from '../steps';

const DIALOG = '[data-test-workspace-create-dialog]';
const field = (name) => document.querySelector(`[data-field="workspace.${name}"] input, [data-field="workspace.${name}"] textarea`);

export default function (assert) {
	return steps(assert)
		.given('Workspace "$name" with code "$code" exists', function (name, code) {
			server.create('workspace', { name, shortCode: code });
		})
		.when('User opens the New workspace dialog', async function () {
			await click('[data-test-list-action="create"]');
			assert.dom(`${DIALOG}[open]`).exists('New workspace dialog is open');
		})
		.when('User fills the workspace form with name "$name" and no code', async function (name) {
			await fillIn(field('name'), name);
		})
		.when('User fills the workspace form with name "$name", code "$code" and description "$description"', async function (name, code, description) {
			await fillIn(field('name'), name);
			await fillIn(field('shortCode'), code);
			await fillIn(field('description'), description);
			await triggerEvent(field('name'), 'focusout');
			await triggerEvent(field('shortCode'), 'focusout');
		})
		.when('User submits the New workspace dialog', async function () {
			await click(`${DIALOG} [data-btn="confirm-create-workspace"]`);
		})
		.when('User clicks on the workspace save button', async function () {
			await click('[data-btn="save"]');
		})
		.when('User clicks on the workspace cancel button', async function () {
			await click(`${DIALOG} [data-btn="cancel"]`);
		})
		.then('Workspace "$name" with code "$code" is stored', function (name, code) {
			let workspace = server.schema.workspaces.findBy({ shortCode: code });
			assert.ok(workspace, 'workspace exists');
			assert.equal(workspace.name, name, 'name stored');
		})
		.then('The New workspace dialog stays open', function () {
			assert.dom(`${DIALOG}[open]`).exists('New workspace dialog stays open');
			assert.dom(`${DIALOG} [data-field="workspace.shortCode"] [data-field-text="message"]`).hasAnyText('short code error shown');
		})
		.then('The New workspace dialog shows the error "$message"', function (message) {
			assert.dom(`${DIALOG}[open]`).exists('New workspace dialog stays open');
			assert.dom(`${DIALOG} [data-test-create-workspace-error]`).includesText(message);
		})
		.then('The short code field shows the error "$message"', function (message) {
			assert.dom('[data-field="workspace.shortCode"] [data-field-text="message"]').includesText(message);
		})
		.then('The workspace form keeps name "$name" and code "$code"', function (name, code) {
			assert.equal(field('name').value, name, 'name kept');
			assert.equal(field('shortCode').value, code, 'code kept');
		})
		.then('The New workspace button is hidden', function () {
			assert.dom('[data-test-data-table]').exists('workspaces list is shown');
			assert.dom('[data-test-list-action="create"]').doesNotExist('New workspace button is hidden');
		});
}
