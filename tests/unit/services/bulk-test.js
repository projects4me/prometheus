/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { Response } from 'miragejs';
import ENV from 'prometheus/config/environment';
import ForbiddenError from 'prometheus/adapters/errors/forbidden-error';
import PermissionAdapterError from 'prometheus/adapters/errors/permission-adapter-error';

const ISSUE_QUERY = {
    query: "((Issue.projectId : 'p 1') AND (Issue.status IN ['new','done']))",
    rels: 'assignedTo,milestone',
    sort: 'Issue.dateCreated',
    order: 'DESC',
    limit: -1
};

module('Unit | Service | bulk', function (hooks) {
    setupTest(hooks);
    setupMirage(hooks);

    hooks.beforeEach(function () {
        this.service = this.owner.lookup('service:bulk');
        this.store = this.owner.lookup('service:store');
        this.bulkCalls = [];
        this.gets = [];
        this.writes = [];
        this.warnings = [];
        this.originalWarn = console.warn;
        console.warn = (...args) => this.warnings.push(args);

        // record each bulk body and each separate GET; the Mirage handlers still answer them
        this.server.pretender.handledRequest = (verb, path, request) => {
            if (verb === 'POST' && path.endsWith('/bulk')) {
                this.bulkCalls.push(JSON.parse(request.requestBody).requests);
            } else if (verb === 'GET') {
                this.gets.push(request.url);
            } else {
                this.writes.push({
                    verb,
                    url: request.url,
                    body: JSON.parse(request.requestBody)
                });
            }
        };
    });

    hooks.afterEach(function () {
        console.warn = this.originalWarn;
    });

    test('it builds the same URL store.query sends, relative to the host', async function (assert) {
        await this.store.query('issue', ISSUE_QUERY);
        let sent = this.gets.at(-1);

        let url = this.service.urlFor('issue', ISSUE_QUERY);

        assert.true(url.startsWith(`/api/v${ENV.api.version}/issue?`), 'relative /api/v1 path');
        assert.strictEqual(`${ENV.api.host}${url}`, sent, 'matches the store.query URL');
    });

    test('it sends one bulk request and pushes each result into the store', async function (assert) {
        this.server.createList('issuestatus', 3);
        this.server.createList('milestone', 2);

        let results = await this.service.query([
            {
                id: 'statuses',
                modelName: 'issuestatus',
                query: { query: '', limit: -1 }
            },
            { id: 'milestones', modelName: 'milestone', query: { limit: -1 } }
        ]);

        assert.strictEqual(this.bulkCalls.length, 1, 'one bulk request');
        assert.deepEqual(
            this.bulkCalls[0].map((item) => [item.id, item.method]),
            [
                ['statuses', 'GET'],
                ['milestones', 'GET']
            ]
        );
        assert.strictEqual(this.bulkCalls[0][1].url, this.service.urlFor('milestone', { limit: -1 }));
        assert.strictEqual(this.gets.length, 0, 'no separate GET calls');

        assert.strictEqual(results.statuses.records.length, 3);
        assert.strictEqual(results.milestones.records.length, 2);
        assert.strictEqual(results.statuses.records[0].constructor.modelName, 'issuestatus', 'Ember Data records');
        assert.strictEqual(this.store.peekAll('issuestatus').length, 3, 'statuses are in the store');
        assert.strictEqual(this.store.peekAll('milestone').length, 2, 'milestones are in the store');
    });

    test('one failing item does not affect the others', async function (assert) {
        this.server.createList('milestone', 2);
        this.server.get('/issuestatus', () => new Response(403, {}, { error: 'Forbidden' }));

        let results = await this.service.query([
            { id: 'statuses', modelName: 'issuestatus', query: {} },
            { id: 'milestones', modelName: 'milestone', query: {} }
        ]);

        assert.strictEqual(this.bulkCalls.length, 1);
        assert.ok(results.statuses.error, 'the failed item has an error');
        assert.true(results.statuses.error instanceof ForbiddenError, 'the adapter error for its status');
        assert.notOk(results.statuses.records);
        assert.strictEqual(results.milestones.records.length, 2, 'the other item still has its records');
        assert.strictEqual(this.warnings.length, 0, 'no fallback');
    });

    test('it splits batches above the limit and merges the results', async function (assert) {
        this.server.createList('milestone', 1);
        let items = Array.from({ length: 26 }, (unused, index) => ({
            id: `m${index}`,
            modelName: 'milestone',
            query: { limit: index + 1 }
        }));

        let results = await this.service.query(items);

        assert.deepEqual(
            this.bulkCalls.map((call) => call.length).sort((a, b) => b - a),
            [25, 1],
            'two bulk requests of 25 and 1'
        );
        assert.strictEqual(Object.keys(results).length, 26, 'every id has a result');
        assert.true(Object.values(results).every((result) => result.records?.length === 1));
    });

    test('a 403 on the bulk call falls back to separate queries', async function (assert) {
        this.server.createList('issuestatus', 2);
        this.server.createList('milestone', 1);
        this.server.post('/bulk', () => new Response(403, {}, { error: 'bulk.create denied' }));

        let results = await this.service.query([
            { id: 'statuses', modelName: 'issuestatus', query: { query: '' } },
            { id: 'milestones', modelName: 'milestone', query: {} }
        ]);

        assert.strictEqual(this.gets.length, 2, 'one GET per item');
        assert.strictEqual(results.statuses.records.length, 2);
        assert.strictEqual(results.milestones.records.length, 1);
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('after a failed bulk call the remaining batches skip bulk too', async function (assert) {
        this.server.createList('milestone', 1);
        this.server.post('/bulk', (schema, request) => {
            this.bulkCalls.push(JSON.parse(request.requestBody).requests);
            return new Response(403, {}, { error: 'bulk.create denied' });
        });
        this.server.pretender.handledRequest = (verb, path, request) => {
            if (verb === 'GET') {
                this.gets.push(request.url);
            }
        };
        let items = Array.from({ length: 26 }, (unused, index) => ({
            id: `m${index}`,
            modelName: 'milestone',
            query: { limit: index + 1 }
        }));

        let results = await this.service.query(items);

        assert.strictEqual(this.bulkCalls.length, 1, 'only the first bulk request was tried');
        assert.strictEqual(this.gets.length, 26, 'every item ran on its own');
        assert.true(Object.values(results).every((result) => result.records?.length === 1));
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('a failed bulk call falls back and keeps per-item errors', async function (assert) {
        this.server.createList('milestone', 1);
        this.server.post('/bulk', () => new Response(500, {}, { error: 'boom' }));
        this.server.get('/issuestatus', () => new Response(404, {}, { error: 'Not Found' }));

        let results = await this.service.query([
            { id: 'statuses', modelName: 'issuestatus', query: {} },
            { id: 'milestones', modelName: 'milestone', query: {} }
        ]);

        assert.ok(results.statuses.error, 'the failing query has its error');
        assert.strictEqual(results.milestones.records.length, 1, 'the other query still has its records');
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('an item no route serves fails on its own without a fallback', async function (assert) {
        this.server.createList('milestone', 1);

        let results = await this.service.query([
            { id: 'x', modelName: 'nosuchresource', query: {} },
            { id: 'milestones', modelName: 'milestone', query: {} }
        ]);

        assert.ok(results.x.error, 'the unknown item has its error');
        assert.strictEqual(results.milestones.records.length, 1);
        assert.strictEqual(this.gets.length, 0, 'no separate request');
        assert.strictEqual(this.warnings.length, 0, 'no fallback');
    });

    test('plain JSON items return status and body and are not pushed to the store', async function (assert) {
        let milestone = this.server.create('milestone');
        let url = `/api/v${ENV.api.version}/milestoneoverview/${milestone.id}?includeHours=true`;

        let results = await this.service.query([{ id: 'overview', url }]);

        assert.strictEqual(this.bulkCalls.length, 1, 'one bulk request');
        assert.strictEqual(this.bulkCalls[0][0].url, url, 'the URL is sent as given');
        assert.strictEqual(this.gets.length, 0, 'no separate GET');
        assert.strictEqual(results.overview.status, 200);
        assert.strictEqual(results.overview.body.openIssues, 0, 'parsed JSON body');
        assert.strictEqual(results.overview.records, undefined, 'no records');
        assert.strictEqual(this.store.peekAll('milestone').length, 0, 'nothing pushed to the store');
    });

    test('a failing plain JSON item has its own error', async function (assert) {
        let url = `/api/v${ENV.api.version}/milestoneoverview/9999`;

        let results = await this.service.query([{ id: 'overview', url }]);

        assert.ok(results.overview.error, 'the item has its error');
    });

    test('plain JSON items fall back to the adapter ajax when the bulk call fails', async function (assert) {
        let milestone = this.server.create('milestone');
        this.server.post('/bulk', () => new Response(403, {}, { error: 'bulk.create denied' }));
        let url = `/api/v${ENV.api.version}/milestoneoverview/${milestone.id}?includeHours=true`;

        let results = await this.service.query([{ id: 'overview', url }]);

        assert.strictEqual(this.gets.length, 1, 'one separate GET');
        assert.strictEqual(results.overview.body.openIssues, 0);
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('it refuses missing or repeated ids', async function (assert) {
        await assert.rejects(
            this.service.query([
                { id: 'a', modelName: 'milestone', query: {} },
                { id: 'a', modelName: 'milestone', query: {} }
            ]),
            /unique id/
        );
        assert.strictEqual(this.bulkCalls.length, 0);
    });

    /**
     * Permission records in Mirage and in the store, unchanged (allowed '0').
     */
    function permissions(context, count, prefix = 'perm') {
        return Array.from({ length: count }, (unused, index) => {
            let attributes = {
                resourceName: `bulktest.action${prefix}${index}`,
                roleId: 'role-1',
                allowed: '0'
            };
            let id = `${prefix}-${index}`;

            context.server.create('permission', { id, ...attributes });
            return context.store.push({
                data: { id, type: 'permission', attributes }
            });
        });
    }

    /**
     * One save item per record, each granting its permission.
     */
    function grants(records, method) {
        return records.map((record) => {
            record.allowed = '1';
            return {
                id: record.id,
                modelName: 'permission',
                record,
                ...(method ? { method } : {})
            };
        });
    }

    test('save sends each item with the URL and body record.save() sends', async function (assert) {
        let [direct, batched, batchedNew] = permissions(this, 3);
        let directNew = this.store.createRecord('permission', {
            resourceName: 'bulktest.actiondirectNew',
            roleId: 'role-1',
            allowed: '1'
        });
        let host = ENV.api.host;

        direct.allowed = '1';
        await direct.save();
        await directNew.save();
        let [patch, post] = this.writes;

        let results = await this.service.save([...grants([batched]), ...grants([batchedNew], 'POST')]);

        assert.strictEqual(this.bulkCalls.length, 1, 'one bulk request');
        let [patchItem, postItem] = this.bulkCalls[0];
        // the direct save's body, for the batched record (its own id when present, and resourceName)
        let like = (body, record) => ({
            ...body,
            data: {
                ...body.data,
                ...(body.data.id !== undefined ? { id: record.id } : {}),
                attributes: {
                    ...body.data.attributes,
                    resourceName: record.resourceName
                }
            }
        });

        assert.deepEqual([patch.verb, post.verb], ['PATCH', 'POST'], 'record.save() sent a PATCH and a POST');
        assert.strictEqual(patchItem.method, 'PATCH', 'PATCH by default for a saved record');
        assert.strictEqual(`${host}${patchItem.url}`, patch.url.replace(direct.id, batched.id), 'the PATCH URL record.save() uses');
        assert.deepEqual(patchItem.body, like(patch.body, batched), 'the PATCH body record.save() sends');
        assert.strictEqual(postItem.method, 'POST', 'POST when forced');
        assert.strictEqual(`${host}${postItem.url}`, post.url, 'the createRecord URL');
        assert.deepEqual(postItem.body, like(post.body, batchedNew), 'the POST body record.save() sends');
        assert.strictEqual(this.writes.length, 2, 'no separate write for the batched items');

        assert.strictEqual(results[batched.id].payload.data.id, batched.id, 'the 2xx body is the payload');
        assert.strictEqual(results[batched.id].record, batched, 'the saved record');
        assert.strictEqual(this.store.peekRecord('permission', batched.id).allowed, '1', 'pushed into the store');
        assert.false(batched.hasDirtyAttributes, 'the saved change is no longer dirty');
        assert.strictEqual(
            this.server.schema.permissions.find(results[batchedNew.id].payload.data.id).allowed,
            '1',
            'Mirage ran the POST'
        );
    });

    test('save defaults to POST for a new record', async function (assert) {
        let record = this.store.createRecord('milestone', { name: 'Bulk' });

        await this.service.save([{ id: 'new', modelName: 'milestone', record }]);

        assert.strictEqual(this.bulkCalls[0][0].method, 'POST');
        assert.strictEqual(this.bulkCalls[0][0].url, `/api/v${ENV.api.version}/milestone`, 'the createRecord URL');
        assert.strictEqual(this.bulkCalls[0][0].body.data.attributes.name, 'Bulk');
    });

    test('save sends 60 items in 3 bulk requests and reports progress after each', async function (assert) {
        let records = permissions(this, 60);
        let progress = [];

        let results = await this.service.save(grants(records), {
            onProgress: (done, total) => progress.push([done, total])
        });

        assert.deepEqual(
            this.bulkCalls.map((call) => call.length),
            [25, 25, 10],
            'three bulk requests, in order'
        );
        assert.deepEqual(
            this.bulkCalls.flat().map((item) => item.id),
            records.map((record) => record.id),
            'items keep their order'
        );
        assert.deepEqual(progress, [
            [25, 60],
            [50, 60],
            [60, 60]
        ]);
        assert.true(
            Object.values(results).every((result) => result.payload && !result.error),
            'every item saved'
        );
        assert.true(this.server.schema.permissions.all().models.every((permission) => permission.allowed === '1'));
        assert.strictEqual(this.writes.length, 0, 'no separate writes');
        assert.strictEqual(this.warnings.length, 0, 'no fallback');
    });

    test('a refused item fails on its own', async function (assert) {
        let records = permissions(this, 3);
        this.server.patch('/permission/:id', (schema, request) => {
            if (request.params.id === records[1].id) {
                return new Response(403, {}, { error: 'Forbidden' });
            }
            return schema.permissions.find(request.params.id).update({ allowed: '1' });
        });

        let results = await this.service.save(grants(records));

        assert.strictEqual(this.bulkCalls.length, 1);
        assert.true(results[records[1].id].error instanceof ForbiddenError, 'the adapter error for its status');
        assert.notOk(results[records[1].id].payload);
        assert.ok(results[records[0].id].payload, 'the item before it saved');
        assert.ok(results[records[2].id].payload, 'the item after it saved');
        assert.strictEqual(this.warnings.length, 0, 'no fallback');
    });

    test('a refused grant keeps the permission adapter error', async function (assert) {
        let [record] = permissions(this, 1);
        this.server.patch('/permission/:id', () => new Response(422, {}, { error: 'Lockout', suggestion: 'Keep one admin' }));

        let results = await this.service.save(grants([record]));

        assert.true(results[record.id].error instanceof PermissionAdapterError);
        assert.strictEqual(results[record.id].error.detail.suggestion, 'Keep one admin', 'the body is kept');
    });

    test('an unchanged record is not sent and still counts as done', async function (assert) {
        let record = this.store.push({
            data: { id: 'm1', type: 'milestone', attributes: { name: 'Same' } }
        });
        let progress = [];

        let results = await this.service.save([{ id: 'm1', modelName: 'milestone', record }], {
            onProgress: (done, total) => progress.push([done, total])
        });

        assert.strictEqual(this.bulkCalls.length, 0, 'no bulk request');
        assert.deepEqual(results.m1, { payload: null, record });
        assert.deepEqual(progress, [[1, 1]]);
    });

    test('without bulk.create the records save one by one, in order, with progress', async function (assert) {
        let records = permissions(this, 30);
        let progress = [];
        this.server.post('/bulk', () => new Response(403, {}, { error: 'bulk.create denied' }));

        let results = await this.service.save(grants(records), {
            onProgress: (done, total) => progress.push([done, total])
        });

        assert.deepEqual(
            this.writes.map((write) => write.verb),
            Array(30).fill('PATCH'),
            'one PATCH per item'
        );
        assert.deepEqual(
            this.writes.map((write) => write.body.data.id),
            records.map((record) => record.id),
            'in order'
        );
        assert.strictEqual(progress.length, 30, 'progress after each item');
        assert.deepEqual(progress.at(-1), [30, 30]);
        assert.true(
            Object.values(results).every((result) => result.payload?.data && result.record),
            'same result shape'
        );
        assert.true(this.server.schema.permissions.all().models.every((permission) => permission.allowed === '1'));
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('after a refused bulk call the fallback keeps per-item errors and skips later batches', async function (assert) {
        let records = permissions(this, 26);
        let bulkTries = 0;
        this.server.post('/bulk', () => {
            bulkTries += 1;
            return new Response(403, {}, { error: 'bulk.create denied' });
        });
        this.server.patch('/permission/:id', (schema, request) => {
            if (request.params.id === records[3].id) {
                return new Response(403, {}, { error: 'Forbidden' });
            }
            return schema.permissions.find(request.params.id).update({ allowed: '1' });
        });

        let results = await this.service.save(grants(records));

        assert.strictEqual(bulkTries, 1, 'only the first bulk request was tried');
        assert.strictEqual(this.writes.length, 26, 'every item saved on its own');
        assert.ok(results[records[3].id].error, 'the refused item has its error');
        assert.strictEqual(Object.values(results).filter((result) => result.payload).length, 25);
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('a 500 on the bulk call does not re-send the writes', async function (assert) {
        let records = permissions(this, 30);
        let progress = [];
        this.server.post('/bulk', () => new Response(500, {}, { error: 'boom' }));

        let results = await this.service.save(grants(records), {
            onProgress: (done, total) => progress.push([done, total])
        });

        assert.strictEqual(this.bulkCalls.length, 1, 'later batches are not sent');
        assert.strictEqual(this.writes.length, 0, 'nothing saved one by one');
        assert.true(
            records.every((record) => results[record.id].error),
            'every item has the error'
        );
        assert.deepEqual(progress.at(-1), [30, 30]);
        assert.strictEqual(this.warnings.length, 1, 'one warning');
    });

    test('save refuses other methods before sending', async function (assert) {
        let [record] = permissions(this, 1);

        await assert.rejects(this.service.save([{ id: 'x', modelName: 'permission', record, method: 'DELETE' }]), /POST and PATCH/);
        assert.strictEqual(this.bulkCalls.length, 0);
    });
});
