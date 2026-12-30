/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { TEST_GIVE_UP_AFTER, TEST_POLL_INTERVAL, TEST_SLOW_AFTER } from 'prometheus/utils/workspace/connection-test';
import { firstMessage } from 'prometheus/utils/workspace/connection-page';

/**
 * The custom fields a connection's connector lists for a trigger event type: POSTs a request for (connection, event
 * type) and re-reads the row every 2 s until it leaves `pending`, giving up after 60 s. The state of each request is
 * kept by its key (`loading`, `slow`, `ready` or `failed`), so the pickers read the fields and the trigger's settings
 * read the error. The latest request for a key wins: a result of an older one is dropped.
 *
 * @class IntegrationFieldListService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class IntegrationFieldListService extends Service {
    @service store;
    @service intl;

    /**
     * The state of each request by key: `{ status, fields, truncated, message }`
     *
     * @property states
     * @type Object
     * @public
     */
    @tracked states = {};

    runs = new Map();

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
     * The loaded fields by key, for the ones that are ready
     *
     * @property fieldsByKey
     * @type Object
     * @public
     */
    get fieldsByKey() {
        return Object.fromEntries(Object.entries(this.states).filter(([, state]) => state.status === 'ready').map(([key, state]) => [key, state.fields]));
    }

    /**
     * Asks for the fields and keeps the state under `key`. Never rejects: a failure is a `failed` state.
     *
     * @method load
     * @param {String} key
     * @param {Object} request `{ connection, eventType }`
     * @param {Function} [cancelled] true when the caller no longer wants the result
     * @return {Promise}
     */
    async load(key, { connection, eventType }, cancelled = () => false) {
        let run = (this.runs.get(key) ?? 0) + 1;
        this.runs.set(key, run);
        let stale = () => this.runs.get(key) !== run || cancelled() || isDestroying(this) || isDestroyed(this);
        this.#set(key, { status: 'loading', fields: [], truncated: false, message: '' });
        let record = this.store.createRecord('integrationfieldlist', { connectionId: connection.id, eventType });
        try {
            try {
                await record.save();
            } catch (error) {
                throw new Error(firstMessage(error) ?? this.intl.t('views.app.workflow.config.customFieldsFailed'));
            }
            await this.#poll(record, key, stale);
            if (stale()) {
                return;
            }
            if (record.status === 'failed') {
                throw new Error(record.error || this.intl.t('views.app.workflow.config.customFieldsFailed'));
            }
            let fields = (Array.isArray(record.fields) ? record.fields : []).filter(entry => entry && typeof entry.path === 'string' && entry.path !== '' && typeof entry.title === 'string' && entry.title !== '');
            this.#set(key, { status: 'ready', fields, truncated: Boolean(record.truncated), message: '' });
        } catch (error) {
            if (!stale() && !error.cancelled) {
                this.#set(key, { status: 'failed', fields: [], truncated: false, message: error.message });
            }
        } finally {
            record.unloadRecord();
        }
    }

    /**
     * Drops the state of a key that no trigger asks for any more
     *
     * @method forget
     * @param {String[]} keep the keys still asked for
     * @public
     */
    forget(keep) {
        for (let key of [...this.runs.keys()]) {
            if (!keep.includes(key)) {
                this.runs.set(key, this.runs.get(key) + 1);
            }
        }
        let kept = Object.fromEntries(Object.entries(this.states).filter(([key]) => keep.includes(key)));
        if (Object.keys(kept).length !== Object.keys(this.states).length) {
            this.states = kept;
        }
    }

    #set(key, state) {
        this.states = { ...this.states, [key]: state };
    }

    async #poll(record, key, stale) {
        let waited = 0;
        let readError = null;
        while (record.status === 'pending') {
            if (stale()) {
                return;
            }
            if (waited >= TEST_GIVE_UP_AFTER) {
                let giveUp = readError ? this.intl.t('views.app.workflow.config.customFieldsReadFailed', { message: readError }) : this.intl.t('views.app.workflow.config.customFieldsGaveUp');
                throw new Error(giveUp);
            }
            await this.delay(TEST_POLL_INTERVAL);
            waited += TEST_POLL_INTERVAL;
            if (stale()) {
                return;
            }
            if (waited >= TEST_SLOW_AFTER && !readError && this.states[key]?.status === 'loading') {
                this.#set(key, { ...this.states[key], status: 'slow' });
            }
            try {
                await record.reload();
                readError = null;
            } catch (error) {
                // ForbiddenError carries statusCode only, no errors[0].status
                let status = Number(error?.errors?.[0]?.status ?? error?.statusCode);
                if (status === 403 || status === 404) {
                    throw new Error(firstMessage(error) ?? this.intl.t('views.app.workflow.config.customFieldsFailed'));
                }
                // any other failed read is tried again until the time is up; the latest error is kept to show then
                readError = firstMessage(error) ?? this.intl.t('views.app.workflow.config.customFieldsFailed');
            }
        }
    }
}
