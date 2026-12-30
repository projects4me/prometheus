/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { customFieldRequests } from 'prometheus/utils/workflow/webhook-fields';

/**
 * Asks Gaia for the custom fields of the connections the workflow's webhook triggers use, so the field pickers can
 * offer them. It renders nothing; the result is kept by the integration-field-list service. A request is made again
 * only when a trigger's connection or event type changes, and polling stops when the editor is left.
 *
 * @class CustomFieldLoader
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {Array} nodes the graph's nodes
 * @argument {Array} connections the workspace's Integrationconnection records
 * @argument {Array} connectors the connector catalog
 */
export default class CustomFieldLoaderComponent extends Component {
    @service integrationFieldList;

    requested = new Set();

    /**
     * @property requests
     * @type Array
     * @public
     */
    get requests() {
        return customFieldRequests(this.args.nodes, this.args.connections, this.args.connectors);
    }

    /**
     * Changes when the set of requests does
     *
     * @property requestKey
     * @type String
     * @public
     */
    get requestKey() {
        return this.requests.map(({ key }) => key).join('|');
    }

    /**
     * @method sync
     * @public
     */
    @action
    sync() {
        let requests = this.requests;
        let keys = requests.map(({ key }) => key);
        this.requested.forEach(key => !keys.includes(key) && this.requested.delete(key));
        this.integrationFieldList.forget(keys);
        requests.filter(({ key }) => !this.requested.has(key)).forEach(({ key, connection, eventType }) => {
            this.requested.add(key);
            this.integrationFieldList.load(key, { connection, eventType }, () => isDestroying(this) || isDestroyed(this));
        });
    }
}
