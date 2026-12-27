/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { objectAt } from 'prometheus/utils/array/object-at';

/**
 * The reads and writes of a connection's test rows: start a test, find the newest one, re-read one.
 *
 * @class IntegrationConnectionTestService
 * @namespace Prometheus.Services
 * @extends Service
 */
export default class IntegrationConnectionTestService extends Service {
    @service store;

    /**
     * POSTs a test for the connection; Gaia queues it
     *
     * @method start
     * @param {Integrationconnection} connection
     * @return {Promise<Integrationconnectiontest>}
     */
    async start(connection) {
        let record = this.store.createRecord('integrationconnectiontest', { connectionId: connection.id });
        try {
            return await record.save();
        } catch (error) {
            record.unloadRecord();
            throw error;
        }
    }

    /**
     * The newest test of the connection
     *
     * @method latest
     * @param {Integrationconnection} connection
     * @return {Promise<Integrationconnectiontest|undefined>}
     */
    async latest(connection) {
        let rows = await this.store.query('integrationconnectiontest', {
            query: `(Integrationconnectiontest.connectionId : ${connection.id})`,
            sort: 'Integrationconnectiontest.dateCreated',
            order: 'DESC',
            limit: 1
        });
        return objectAt(rows, 0);
    }

    /**
     * Re-reads the row
     *
     * @method reread
     * @param {Integrationconnectiontest} record
     * @return {Promise<Integrationconnectiontest>}
     */
    reread(record) {
        return record.reload();
    }
}
