/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { TEST_GIVE_UP_AFTER, TEST_POLL_INTERVAL } from 'prometheus/utils/workspace/connection-test';
import { cacheKey, choicesOf } from 'prometheus/utils/workflow/option-list';
import { firstMessage } from 'prometheus/utils/workspace/connection-page';

/**
 * The choices of a connector action field: POSTs a request for (connection, operation, field, context) and re-reads
 * the row every 2 s until it leaves `pending`, giving up after 60 s. A result is cached for the session by
 * its key, and a request still running for a key is shared, so two rows that ask the same question wait once.
 *
 * @class IntegrationOptionListService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class IntegrationOptionListService extends Service {
    @service store;
    @service intl;

    cache = new Map();
    running = new Map();

    /**
     * Resolves after `ms`; a test replaces it so nothing waits
     *
     * @method delay
     * @param {Number} ms
     * @return {Promise}
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * The choices for the request
     *
     * @method load
     * @param {Object} request `{ connection, operation, field, context }`
     * @param {Object} [handlers] `{ refresh, cancelled, onWaited }`: `refresh` skips the cache, `cancelled()` stops
     *   the polling, `onWaited(ms)` is told how long the wait has lasted
     * @return {Promise<Object>} `{ options: [{ value, label }], truncated }`; rejects with an Error whose message is
     *   what to show
     */
    async load({ connection, operation, field, context = {} }, { refresh = false, cancelled = () => false, onWaited = () => {} } = {}) {
        let key = cacheKey(connection.id, operation, field, context);
        if (!refresh && this.cache.has(key)) {
            return this.cache.get(key);
        }
        if (!refresh && this.running.has(key)) {
            try {
                return await this.running.get(key);
            } catch (error) {
                // the request was shared with a caller that gave up: ask again unless this one has too
                if (error.cancelled && !cancelled()) {
                    return this.load({ connection, operation, field, context }, { cancelled, onWaited });
                }
                throw error;
            }
        }
        let promise = this.#fetch({ connection, operation, field, context }, { cancelled, onWaited })
            .then(result => {
                if (this.running.get(key) === promise) {
                    this.cache.set(key, result);
                }
                return result;
            })
            .finally(() => {
                if (this.running.get(key) === promise) {
                    this.running.delete(key);
                }
            });
        this.running.set(key, promise);
        return promise;
    }

    #cancelledError() {
        let error = new Error('cancelled');
        error.cancelled = true;
        return error;
    }

    async #fetch({ connection, operation, field, context }, { cancelled, onWaited }) {
        let record = this.store.createRecord('integrationoptionlist', { connectionId: connection.id, operation, field, context });
        try {
            await record.save();
        } catch (error) {
            record.unloadRecord();
            throw new Error(firstMessage(error) ?? this.intl.t('views.app.workflow.config.optionsFailed'));
        }
        try {
            return await this.#poll(record, { cancelled, onWaited });
        } finally {
            record.unloadRecord();
        }
    }

    async #poll(record, { cancelled, onWaited }) {
        let waited = 0;
        while (record.status === 'pending') {
            if (cancelled()) {
                throw this.#cancelledError();
            }
            if (waited >= TEST_GIVE_UP_AFTER) {
                throw new Error(this.intl.t('views.app.workflow.config.optionsGaveUp'));
            }
            await this.delay(TEST_POLL_INTERVAL);
            waited += TEST_POLL_INTERVAL;
            onWaited(waited);
            if (cancelled()) {
                throw this.#cancelledError();
            }
            try {
                await record.reload();
            } catch (error) {
                let status = Number(error?.errors?.[0]?.status);
                if (status === 403 || status === 404) {
                    throw new Error(firstMessage(error) ?? this.intl.t('views.app.workflow.config.optionsFailed'));
                }
                // any other failed read is tried again until the time is up
            }
        }
        if (record.status === 'failed') {
            throw new Error(record.error || this.intl.t('views.app.workflow.config.optionsFailed'));
        }
        return { options: choicesOf(record.options), truncated: Boolean(record.truncated) };
    }
}
