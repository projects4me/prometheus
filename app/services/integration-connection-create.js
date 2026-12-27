/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';

/**
 * Creates an integration connection. The create response carries the webhook secret once; it is handed back to
 * the caller and the record is unloaded at once, so neither the secret nor the credentials stay in the store.
 *
 * @class IntegrationConnectionCreateService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class IntegrationConnectionCreateService extends Service {
    @service store;

    /**
     * @method create
     * @param {Object} attrs `{ workspaceId, connectorKey, connectorVersion, name, config, credentials }`
     * @return {Promise<Object>} `{ id, hookUrl, hookSecret }`, the hook values only for connectors with triggers
     * @throws the rejected save, after dropping the draft record
     */
    async create(attrs) {
        let record = this.store.createRecord('integrationconnection', attrs);
        try {
            await record.save();
            return { id: record.id, hookUrl: record.hookUrl, hookSecret: record.hookSecret };
        } finally {
            // success or refusal, nothing stays in the store; the form keeps what was typed
            record.unloadRecord();
        }
    }
}
