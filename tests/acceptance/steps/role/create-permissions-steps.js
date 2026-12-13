import steps from '../steps';
import { Response } from 'miragejs';
import ENV from 'prometheus/config/environment';
import { click, settled, waitUntil } from '@ember/test-helpers';
import { chooseOption } from 'prometheus/tests/helpers/select';

let bulkCalls = 0;
const ACTION_LABELS = { '1': 'Allow', '0': 'None' };
const FIELD_LABELS = { none: 'None', read: 'Read Only', write: 'Write + Read' };

export default function (assert) {
    return steps(assert)
        .given('Gaia refuses to save permission $resourceName with "$message"', function (resourceName, message) {
            let refuse = (original) => (schema, request) => {
                let body = JSON.parse(request.requestBody);
                let attributes = (body.data || body).attributes || {};
                if (attributes.resourceName === resourceName) {
                    return new Response(422, {}, { suggestion: message });
                }
                return original(schema, request);
            };
            let url = `${ENV.api.host}/api/v${ENV.api.version}/permission`;
            let post = server.pretender._handlerFor('POST', url, { method: 'POST', url, requestHeaders: {} }).handler;
            let patchUrl = `${url}/1`;
            let patch = server.pretender._handlerFor('PATCH', patchUrl, { method: 'PATCH', url: patchUrl, requestHeaders: {} }).handler;
            server.post('/permission', refuse(async (schema, request) => {
                let [code, headers, body] = await post(request);
                return new Response(code, headers, typeof body === 'string' && body ? JSON.parse(body) : body);
            }));
            server.patch('/permission/:id', refuse(async (schema, request) => {
                let [code, headers, body] = await patch(request);
                return new Response(code, headers, typeof body === 'string' && body ? JSON.parse(body) : body);
            }));
            assert.ok(true, `Gaia refuses permission ${resourceName}`);
        })
        .given('The bulk calls are counted', function () {
            let url = `${ENV.api.host}/api/v${ENV.api.version}/bulk`;
            let bulk = server.pretender._handlerFor('POST', url, { method: 'POST', url, requestHeaders: {} }).handler;
            bulkCalls = 0;
            server.post('/bulk', async (schema, request) => {
                bulkCalls += 1;
                let [code, headers, body] = await bulk(request);
                return new Response(code, headers, typeof body === 'string' && body ? JSON.parse(body) : body);
            });
            assert.ok(true, 'The bulk calls are counted');
        })
        .given('Gaia refuses the bulk resource without bulk.create', function () {
            server.post('/bulk', () => new Response(403, {}, { error: 'bulk.create denied' }));
            assert.ok(true, 'bulk.create is denied');
        })
        .when('User discards the permission changes', async function () {
            await click('[data-role="role-permissions"] [data-btn="discard"]');
            assert.ok(true, 'User discards the permission changes');
        })
        .when('User sets action permission $resourceName to $allowed', async function (resourceName, allowed) {
            let selector = `[data-role="permission-actions"] [data-field="action-${resourceName}"] .field-select__control`;
            assert.ok(document.querySelector(selector), `Action permission select for ${resourceName} exists`);
            await chooseOption(selector, ACTION_LABELS[allowed] ?? allowed);
            await settled();
            assert.ok(true, `User sets action permission ${resourceName} to ${allowed}`);
        })
        .when('User opens fields permissions tab', async function () {
            await click('[data-role="permissions"] [data-tab="fields"]');
            assert.ok(document.querySelector('[data-role="permission-fields"]'), 'Fields permissions tab pane is active');
            assert.ok(true, 'User opens fields permissions tab');
        })
        .when('User sets field $field access to $mode', async function (field, mode) {
            let selector = `[data-role="permission-fields"] [data-field="field-access-issue.${field}"] .field-select__control`;
            assert.ok(document.querySelector(selector), `Field access select for ${field} exists`);
            await chooseOption(selector, FIELD_LABELS[mode] ?? mode);
            await settled();
            assert.ok(true, `User sets field ${field} access to ${mode}`);
        })
        .when('User saves role permissions', async function () {
            await click('[data-role="role-permissions"] [data-btn="save"]');
            assert.ok(true, 'User saves role permissions');
        })
        .when('User reopens role $roleId', async function (roleId) {
            await settled();
            let other = String(roleId) === '1' ? '3' : '1';
            await click(`[data-role-browser] [data-role="${other}"]`);
            await click(`[data-role-browser] [data-role="${roleId}"]`);
            assert.ok(true, `User reopens role ${roleId}`);
        })
        .then('Action permission $resourceName is created for role $roleId with allowed $allowed', function (resourceName, roleId, allowed) {
            let permission = server.schema.permissions.where({
                resourceName,
                roleId: String(roleId)
            }).models[0];

            assert.ok(permission, `Permission ${resourceName} exists for role ${roleId}`);
            assert.strictEqual(
                String(permission.allowed),
                String(allowed),
                `Permission ${resourceName} allowed is ${allowed}`
            );
        })
        .then('Field permission $resourceName is created for role $roleId with mode $mode', function (resourceName, roleId, mode) {
            let permission = server.schema.permissions.where({
                resourceName,
                roleId: String(roleId)
            }).models[0];

            assert.ok(permission, `Field permission ${resourceName} exists for role ${roleId}`);
            assert.strictEqual(
                String(permission.allowed),
                String(mode),
                `Field permission ${resourceName} mode is ${mode}`
            );
        })
        .then('Field $resourceName triples for role $roleId are get $getFlag create $createFlag update $updateFlag', function (resourceName, roleId, getFlag, createFlag, updateFlag) {
            let expected = {
                get: String(getFlag),
                create: String(createFlag),
                update: String(updateFlag)
            };

            ['get', 'create', 'update'].forEach((action) => {
                let triple = server.schema.permissions.where({
                    resourceName: `${resourceName}.${action}`,
                    roleId: String(roleId)
                }).models[0];

                assert.ok(triple, `Field triple ${resourceName}.${action} exists for role ${roleId}`);
                assert.strictEqual(
                    String(triple.allowed),
                    expected[action],
                    `Field triple ${resourceName}.${action} allowed is ${expected[action]}`
                );
            });
        })
        .then('Field $field access mode is $mode', function (field, mode) {
            let row = document.querySelector(
                `[data-role="permission-fields"] [data-permission-module="issue"] [data-field-group="${field}"]`
            );
            assert.ok(row, `Field row for ${field} exists`);
            assert.strictEqual(
                row.getAttribute('data-field-access'),
                mode,
                `Field ${field} access mode is ${mode}`
            );
        })
        .then('The permissions were saved with $count bulk calls', function (count) {
            let calls = { length: bulkCalls };
            assert.strictEqual(calls.length, Number(count), `${count} bulk call(s) were sent`);
        })
        .then('Action permission $resourceName has the message "$message"', function (resourceName, message) {
            let line = document.querySelector(
                `[data-role="permission-actions"] [data-field="action-${resourceName}"] [data-field-select="message"]`
            );
            assert.ok(line?.textContent.includes(message), `Permission ${resourceName} shows "${message}", got "${line?.textContent.trim()}"`);
        })
        .then('The permissions footer shows "$text"', function (text) {
            let count = document.querySelector('[data-role="role-permissions"] [data-role="unsaved-count"]');
            assert.strictEqual(count?.textContent.trim(), text, `The footer shows "${text}"`);
        })
        .then('The permission buttons are disabled', function () {
            ['save', 'discard'].forEach((name) => {
                let button = document.querySelector(`[data-role="role-permissions"] [data-btn="${name}"]`);
                assert.ok(button?.disabled, `The ${name} button is disabled`);
            });
        })
        .then('The permissions failure message is shown', async function () {
            let messageEl = await waitUntil(() => document.querySelector('[data-test-toast="err"] [data-test-toast-text]'));
            assert.ok(messageEl.textContent.includes('1 of 3 changes not saved'), 'The failure toast counts the refused change');
        })
        .then('Permission update success message is shown', async function () {
            let messageEl = await waitUntil(() => document.querySelector('[data-test-toast="ok"] [data-test-toast-text]'));
            assert.ok(messageEl, 'Permission success messenger exists');
            assert.ok(
                messageEl.textContent.includes('Permissions Updated'),
                'Permission update success message is shown'
            );
        });
}
