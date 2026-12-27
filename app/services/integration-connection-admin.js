/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';

/**
 * The writes of one integration connection: edit, status, webhook secret rotation and delete. A refused write
 * rolls the record back and rethrows, so the page shows what Gaia has; an accepted one reloads the record, so the
 * masked fields and the health are Gaia's.
 *
 * @class IntegrationConnectionAdminService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class IntegrationConnectionAdminService extends Service {
    @service store;

    /**
     * @method save
     * @param {Integrationconnection} record
     * @param {Object} attrs `{ name, config, credentials }`, credentials only with the secrets the user typed
     * @return {Promise}
     */
    save(record, { name, config, credentials }) {
        record.name = name;
        record.config = config;
        if (credentials && Object.keys(credentials).length) {
            record.credentials = credentials;
        }
        return this.persist(record);
    }

    /**
     * @method saveLimits
     * @param {Integrationconnection} record
     * @param {Object} limits key to the override; a key left out inherits
     * @return {Promise}
     */
    saveLimits(record, limits) {
        record.limits = limits;
        return this.persist(record);
    }

    /**
     * @method setStatus
     * @param {Integrationconnection} record
     * @param {String} status active, paused or disabled
     * @return {Promise}
     */
    setStatus(record, status) {
        record.status = status;
        return this.persist(record);
    }

    /**
     * Rotates the webhook secret: PATCH `hookSecret: null`. The new URL and secret are handed to the caller and
     * dropped from the store at once, so they stay in the caller's state only.
     *
     * @method rotate
     * @param {Integrationconnection} record
     * @return {Promise<Object>} `{ hookUrl, hookSecret }`
     */
    async rotate(record) {
        // a placeholder first, so setting null is a change even when the store holds no secret
        this.writeHook(record, '');
        record.hookSecret = null;
        let hook;
        try {
            await record.save();
            hook = { hookUrl: record.hookUrl, hookSecret: record.hookSecret };
        } catch (error) {
            try {
                record.rollbackAttributes();
            } catch {
                // the original error is the one to report
            }
            throw error;
        } finally {
            this.writeHook(record, null);
        }
        await this.refresh(record);
        return hook;
    }

    /**
     * @method remove
     * @param {Integrationconnection} record
     * @return {Promise}
     */
    async remove(record) {
        try {
            await record.destroyRecord();
        } catch (error) {
            record.rollbackAttributes();
            throw error;
        }
        record.unloadRecord();
    }

    async persist(record) {
        try {
            await record.save();
        } catch (error) {
            record.rollbackAttributes();
            throw error;
        }
        await this.refresh(record);
    }

    async refresh(record) {
        try {
            await record.reload();
        } catch {
            // the save response already updated the record; the next action reads it again
        }
    }

    writeHook(record, value) {
        this.store.push({ data: { type: 'integrationconnection', id: record.id, attributes: { hookUrl: value, hookSecret: value } } });
    }
}
