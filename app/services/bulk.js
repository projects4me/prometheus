/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import ENV from 'prometheus/config/environment';
import ForbiddenError from 'prometheus/adapters/errors/forbidden-error';
import UnauthorizedError from 'prometheus/adapters/errors/unauthorized-error';

/**
 * Batches independent store queries into one `POST /api/v1/bulk` request (Gaia's bulk resource,
 * gaia/docs/architecture/bulk/decisions.md) and returns ordinary Ember Data records.
 *
 * Each item is `{ id, modelName, query }`, where `query` is the options object a route would pass to
 * `store.query(modelName, query)`. Instead, an item may be `{ id, url }`: a relative `/api/v1/...` GET that
 * returns `{ status, body }` with the parsed JSON, never pushed to the store (its fallback uses the adapter's
 * ajax). `query(items)` resolves to a map `id → { records, meta }` or
 * `id → { error }`; one failing item never affects the others. When the bulk call itself fails
 * (no bulk.create permission, network error, a non-200 answer) the items run as separate
 * `store.query` calls and come back in the same shape.
 *
 * `save(items, { onProgress })` batches record saves (POST/PATCH) the same way: each item's URL and body
 * come from its model's adapter, exactly as `record.save()` sends them, and the result is a map
 * `id → { payload, record }` or `id → { error }`. See docs/architecture/bulk/.
 *
 * @class BulkService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class BulkService extends Service {
    /**
     * Ember Data store the records land in.
     *
     * @property store
     * @type Ember.Service
     * @public
     */
    @service store;

    /**
     * The most calls one bulk request may hold; larger batches are split.
     *
     * @property maxRequests
     * @type Number
     * @public
     */
    get maxRequests() {
        return ENV.APP.bulkMaxRequests;
    }

    /**
     * Runs the queries in as few bulk requests as the limit allows. Batches above the limit are sent
     * one after another (Gaia runs each batch under one PHP time limit); once a bulk request fails,
     * that batch and the remaining ones run as separate store.query calls.
     *
     * @method query
     * @param {Array<{id: String, modelName: String, query: Object}>} items The queries, ids unique
     * @return {Promise<Object>} id → { records, meta } or { error }
     * @public
     */
    async query(items) {
        this._assertUniqueIds(items);

        let results = {};
        let failure = null;

        for (let chunk of this._chunk(items, this.maxRequests)) {
            // built outside the try: a bad modelName is a programming error, not a reason to fall back
            let requests = chunk.map((item) => this._requestFor(item));
            let responses = null;

            if (!failure) {
                try {
                    responses = await this._send(requests);
                } catch (error) {
                    failure = error;
                }
            }

            Object.assign(results, responses ? this._resultsFor(chunk, requests, responses) : await this._runSeparately(chunk));
        }

        if (failure) {
            console.warn('bulk: the bulk request failed; ran the queries as separate requests instead.', failure);
        }

        return results;
    }

    /**
     * Saves records in as few bulk requests as the limit allows. Each item is
     * `{ id, modelName, record, method }`: `method` is 'POST' or 'PATCH' and defaults to POST for a
     * `record.isNew` record, PATCH otherwise (force POST for a record that exists only on the client).
     * The model's adapter builds each request (`saveRequestFor`), so an item carries the URL and body
     * `record.save()` would send. Batches are sent one after another, in order; Gaia runs the items in
     * order with no rollback. Once a bulk request is refused (403 or 401), that batch and the remaining ones are
     * saved one by one through the adapter, in order. Any other failure (5xx, network, no responses) may
     * come after some items ran, so that batch and the remaining ones get that error and are not sent.
     * Either way one warning is logged.
     *
     * @method save
     * @param {Array<{id: String, modelName: String, record: Object, method: String}>} items The saves, ids unique
     * @param {Object} [options]
     * @param {Function} [options.onProgress] Called with (done, total) after each bulk request, or after each
     *     item once saving one by one
     * @return {Promise<Object>} id → { payload, record } (the 2xx body, pushed into the store; payload is null
     *     when a PATCH had nothing to send) or { error } (the adapter's error for that item)
     * @public
     */
    async save(items, { onProgress } = {}) {
        this._assertUniqueIds(items);

        // built outside the try: a bad modelName or method is a programming error, not a reason to fall back
        let writes = items.map((item) => this._writeFor(item));
        let total = writes.length;
        let done = 0;
        let results = {};
        let failure = null;

        for (let chunk of this._chunk(writes, this.maxRequests)) {
            let sendable = chunk.filter((write) => write.request);
            let responses = null;

            if (!failure && sendable.length) {
                sendable.forEach((write) => this._noteLocalWrite(write));
                try {
                    responses = await this._send(sendable.map((write) => this._bulkItemFor(write)));
                } catch (error) {
                    failure = error;
                }
            }

            if (responses || !sendable.length) {
                let byId = new Map((responses ?? []).map((response) => [response.id, response]));

                for (let write of chunk) {
                    results[write.id] = this._writeResultFor(write, byId.get(write.id));
                }
                done += chunk.length;
                onProgress?.(done, total);
                continue;
            }

            if (!this._wasRefused(failure)) {
                // the server may have run part of this batch: never re-send a write whose outcome is unknown
                for (let write of chunk) {
                    results[write.id] = { error: failure };
                }
                done += chunk.length;
                onProgress?.(done, total);
                continue;
            }

            for (let write of chunk) {
                results[write.id] = await this._saveOne(write);
                done += 1;
                onProgress?.(done, total);
            }
        }

        if (failure) {
            console.warn(
                this._wasRefused(failure)
                    ? 'bulk: the bulk request was refused; saved the records one by one instead.'
                    : 'bulk: the bulk request failed; the remaining records were not saved.',
                failure
            );
        }

        return results;
    }

    /**
     * Whether a failed bulk call was refused before Gaia ran any item: a 403 (no bulk.create) or a 401
     * the token refresh could not recover. The adapter's errors carry no status, so these are told apart by
     * their class. Any other failure (5xx, network error, an answer without responses) may come after some
     * items ran, so those writes are not repeated.
     *
     * @method _wasRefused
     * @param {Error} error The bulk call's error
     * @return {Boolean} true when saving one by one is safe
     * @private
     */
    _wasRefused(error) {
        return error instanceof ForbiddenError || error instanceof UnauthorizedError;
    }

    /**
     * The relative URL (`/api/v1/...?...`) store.query sends for this model and query: the model's
     * adapter builds it exactly as its query() does.
     *
     * @method urlFor
     * @param {String} modelName The model name
     * @param {Object} query The store.query options
     * @return {String} The relative URL with its serialized query string
     * @public
     */
    urlFor(modelName, query = {}) {
        let adapter = this.store.adapterFor(modelName);
        let url = adapter.buildURL(modelName, null, null, 'query', query);
        let data = adapter.sortQueryParams ? adapter.sortQueryParams(query) : query;

        return this._relative(adapter, adapter.ajaxOptions(url, 'GET', { data }).url);
    }

    /**
     * The bulk item for one query.
     *
     * @method _requestFor
     * @param {Object} item The query item
     * @return {Object} { id, method, url, body }
     * @private
     */
    _requestFor(item) {
        let url = item.url ?? this.urlFor(item.modelName, item.query);

        return { id: item.id, method: 'GET', url, body: null };
    }

    /**
     * Sends one bulk request through the application adapter (token refresh, 401 retry, test waiter).
     *
     * @method _send
     * @param {Array} requests The bulk items
     * @return {Promise<Array>} The bulk responses
     * @throws when the request fails or the answer has no responses
     * @private
     */
    async _send(requests) {
        let adapter = this.store.adapterFor('application');
        let payload = await adapter.ajax(adapter.buildURL('bulk'), 'POST', {
            data: { requests }
        });

        if (!Array.isArray(payload?.responses)) {
            throw new Error('bulk: the answer has no responses');
        }

        return payload.responses;
    }

    /**
     * Matches the bulk responses to their items by id.
     *
     * @method _resultsFor
     * @param {Array} items The items of this batch
     * @param {Array} requests Their bulk items, in the same order
     * @param {Array} responses The bulk responses
     * @return {Object} id → result
     * @private
     */
    _resultsFor(items, requests, responses) {
        let adapter = this.store.adapterFor('application');
        let byId = new Map(responses.map((response) => [response.id, response]));
        let results = {};

        items.forEach((item, index) => {
            results[item.id] = this._resultFor(adapter, item, byId.get(item.id), requests[index].url);
        });

        return results;
    }

    /**
     * Pushes a successful response into the store, or turns a failed one into the adapter's error.
     *
     * @method _resultFor
     * @param {Object} adapter The application adapter
     * @param {Object} item The query item
     * @param {Object} response Its bulk response, if any
     * @param {String} url The URL the item was sent with
     * @return {Object} { records, meta } or { error }
     * @private
     */
    _resultFor(adapter, item, response, url) {
        if (!response) {
            return { error: new Error(`bulk: no response for "${item.id}"`) };
        }

        let body = response.body ?? {};

        if (response.status < 200 || response.status >= 300) {
            return {
                error: adapter.handleResponse(response.status, {}, body, {
                    method: 'GET',
                    url
                })
            };
        }

        if (item.url) {
            return { status: response.status, body: response.body };
        }

        try {
            let modelClass = this.store.modelFor(item.modelName);
            let serializer = this.store.serializerFor(item.modelName);
            let normalized = serializer.normalizeResponse(this.store, modelClass, body, null, 'query');
            let records = this.store.push(normalized);

            return {
                records: Array.isArray(records) ? records : [records].filter(Boolean),
                meta: normalized.meta
            };
        } catch (error) {
            return { error };
        }
    }

    /**
     * Fallback: runs each item as its own store.query, in parallel, with the same result shape.
     *
     * @method _runSeparately
     * @param {Array} items The items of the failed batch
     * @return {Promise<Object>} id → result
     * @private
     */
    async _runSeparately(items) {
        let settled = await Promise.allSettled(items.map((item) => this._runOne(item)));
        let results = {};

        items.forEach((item, index) => {
            let outcome = settled[index];

            if (outcome.status !== 'fulfilled') {
                results[item.id] = { error: outcome.reason };
            } else if (item.url) {
                results[item.id] = outcome.value;
            } else {
                results[item.id] = {
                    records: [...outcome.value],
                    meta: outcome.value.meta
                };
            }
        });

        return results;
    }

    /**
     * Runs one item on its own: a plain JSON item through the adapter's ajax (token refresh, 401 retry),
     * a query item through store.query.
     *
     * @method _runOne
     * @param {Object} item The query or plain JSON item
     * @return {Promise<Object>} The query result, or { status, body } for a plain JSON item
     * @private
     */
    async _runOne(item) {
        if (!item.url) {
            return this.store.query(item.modelName, item.query);
        }

        let adapter = this.store.adapterFor('application');
        let body = await adapter.ajax(`${adapter.host || ''}${item.url}`, 'GET');

        return { status: 200, body };
    }

    /**
     * Prepares one save: the model's adapter builds the request record.save() would send.
     *
     * @method _writeFor
     * @param {Object} item The save item { id, modelName, record, method }
     * @return {Object} { id, modelName, record, method, adapter, request }; request is null when a PATCH
     *     has nothing to send
     * @throws when the method is not POST or PATCH
     * @private
     */
    _writeFor(item) {
        let method = item.method ?? (item.record.isNew ? 'POST' : 'PATCH');

        if (method !== 'POST' && method !== 'PATCH') {
            throw new Error(`bulk: save supports POST and PATCH, not "${method}" ("${item.id}")`);
        }

        let adapter = this.store.adapterFor(item.modelName);
        // the same snapshot record.save() hands its adapter
        let snapshot = item.record._createSnapshot();
        let request = adapter.saveRequestFor(this.store, snapshot, method) || null;

        return {
            id: item.id,
            modelName: item.modelName,
            record: item.record,
            method,
            adapter,
            request
        };
    }

    /**
     * The bulk item for one save: the adapter's URL made relative, its body as JSON.
     *
     * @method _bulkItemFor
     * @param {Object} write The prepared save
     * @return {Object} { id, method, url, body }
     * @private
     */
    _bulkItemFor(write) {
        return {
            id: write.id,
            method: write.method,
            url: this._relative(write.adapter, write.request.url),
            body: write.request.data
        };
    }

    /**
     * Turns one save's bulk response into its result: a 2xx body is pushed into the store, any other
     * status becomes the model adapter's error for it.
     *
     * @method _writeResultFor
     * @param {Object} write The prepared save
     * @param {Object} response Its bulk response, if any
     * @return {Object} { payload, record } or { error }
     * @private
     */
    _writeResultFor(write, response) {
        if (!write.request) {
            return { payload: null, record: write.record };
        }

        if (!response) {
            return { error: new Error(`bulk: no response for "${write.id}"`) };
        }

        let body = response.body ?? {};

        if (response.status < 200 || response.status >= 300) {
            return { error: this._errorFor(write, response.status, body) };
        }

        return this._saved(write, response.body);
    }

    /**
     * The model adapter's error for a failed save (e.g. PermissionAdapterError for a refused grant), or the
     * application adapter's when the model adapter has none for that status.
     *
     * @method _errorFor
     * @param {Object} write The prepared save
     * @param {Number} status The item's status
     * @param {Object} body The item's body
     * @return {Error} The error
     * @private
     */
    _errorFor(write, status, body) {
        let requestData = { method: write.method, url: write.request.url };
        let error;

        try {
            error = write.adapter.handleResponse(status, {}, body, requestData);
        } catch (thrown) {
            return thrown;
        }

        if (!error || error === body) {
            error = this.store.adapterFor('application').handleResponse(status, {}, body, requestData);
        }

        return error;
    }

    /**
     * Pushes a saved record's answer into the store with the model's serializer, as record.save() does.
     *
     * @method _saved
     * @param {Object} write The prepared save
     * @param {Object} payload The 2xx body
     * @return {Object} { payload, record } or { error } when the body can't be normalized
     * @private
     */
    _saved(write, payload) {
        this._noteLocalWrite(write, payload?.data?.id);

        if (!payload?.data) {
            return { payload: payload ?? null, record: write.record };
        }

        try {
            let modelClass = this.store.modelFor(write.modelName);
            let serializer = this.store.serializerFor(write.modelName);
            let requestType = write.method === 'POST' ? 'createRecord' : 'updateRecord';
            let normalized = serializer.normalizeResponse(this.store, modelClass, payload, write.record.id, requestType);
            let record = this.store.push(normalized);

            return { payload, record: record ?? write.record };
        } catch (error) {
            return { error };
        }
    }

    /**
     * Fallback: saves one record through its adapter's ajax (token refresh, 401 retry), with the same
     * request and result shape as a bulk item.
     *
     * @method _saveOne
     * @param {Object} write The prepared save
     * @return {Promise<Object>} { payload, record } or { error }
     * @private
     */
    async _saveOne(write) {
        if (!write.request) {
            return { payload: null, record: write.record };
        }

        this._noteLocalWrite(write);

        try {
            let payload = await write.adapter.ajax(write.request.url, write.method, {
                data: write.request.data
            });

            return this._saved(write, payload);
        } catch (error) {
            return { error };
        }
    }

    /**
     * Marks the write as this tab's own, as createRecord/updateRecord do, so Hermes drops its echo.
     *
     * @method _noteLocalWrite
     * @param {Object} write The prepared save
     * @param {String} [id] The saved id, when the answer has one
     * @return {void}
     * @private
     */
    _noteLocalWrite(write, id = write.record.id) {
        write.adapter.noteLocalWrite?.(write.modelName, id);
    }

    /**
     * Gaia refuses a batch with a missing or repeated id, and the result map is keyed by id.
     *
     * @method _assertUniqueIds
     * @param {Array} items The query items
     * @return {void}
     * @private
     */
    _assertUniqueIds(items) {
        let ids = new Set();

        for (let item of items) {
            if (!item.id || ids.has(item.id)) {
                throw new Error(`bulk: every item needs a unique id ("${item.id}")`);
            }
            ids.add(item.id);
        }
    }

    /**
     * Splits the items into batches of at most `size`.
     *
     * @method _chunk
     * @param {Array} items The items
     * @param {Number} size The batch size
     * @return {Array<Array>} The batches
     * @private
     */
    _chunk(items, size) {
        let chunks = [];

        for (let start = 0; start < items.length; start += size) {
            chunks.push(items.slice(start, start + size));
        }

        return chunks;
    }

    /**
     * Drops the adapter's host so the URL is the relative `/api/v1/...` path Gaia's bulk resource expects.
     *
     * @method _relative
     * @param {Object} adapter The model's adapter
     * @param {String} url The absolute or host-relative URL
     * @return {String} The relative URL
     * @private
     */
    _relative(adapter, url) {
        let host = adapter.host || '';
        let path = host && url.startsWith(host) ? url.slice(host.length) : url;

        return path.startsWith('/') ? path : `/${path}`;
    }
}
