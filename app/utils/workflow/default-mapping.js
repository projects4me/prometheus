/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { findConnector } from 'prometheus/utils/workspace/integrations';
import { operationOf } from 'prometheus/utils/workflow/connector-action';

/**
 * The default mappings a connector declares in the catalog: a trigger's `defaultMappings` (native step kind =>
 * config) and an operation's `defaultInputs` (record type => inputs). Values are brace text or `{ expr: tree }`
 * and are stored as they are. A default only fills a field that is empty.
 *
 * @class DefaultMapping
 * @namespace Prometheus.Utils.Workflow
 */

/**
 * @method isBlank
 * @param {*} value
 * @return {Boolean} whether a field holds no value
 * @private
 */
function isBlank(value) {
    return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

/**
 * @method isMap
 * @param {*} value
 * @return {Boolean}
 * @private
 */
function isMap(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Trigger kinds that are not Projects4Me record events, so give no record to read
 *
 * @property NON_EVENT_TRIGGERS
 * @type Array
 * @private
 */
const NON_EVENT_TRIGGERS = ['inbound_webhook', 'schedule', 'called'];

/**
 * Where the defaults of a graph come from: the default mappings of its inbound webhook trigger's event, and the
 * record type of its Projects4Me event triggers
 *
 * @method mappingSource
 * @param {Array} nodes the graph's nodes
 * @param {Array} connections the workspace's Integrationconnection records
 * @param {Array} connectors the connector catalog
 * @param {String} recordType the record type of the event triggers, lower case ('issue', 'milestone')
 * @return {Object} { mappings, recordType }
 * @public
 */
export function mappingSource(nodes = [], connections = [], connectors = [], recordType = '') {
    let triggers = nodes.filter(node => node.category === 'trigger');
    let mappings = {};
    triggers.filter(node => node.kind === 'inbound_webhook').forEach(node => {
        let connection = connections.find(entry => entry.name === node.config?.connection);
        let connector = connection ? findConnector(connectors, connection) : null;
        let trigger = (Array.isArray(connector?.triggers) ? connector.triggers : []).find(entry => entry.eventType === node.config?.eventType);
        if (isMap(trigger?.defaultMappings)) {
            Object.entries(trigger.defaultMappings).forEach(([kind, config]) => {
                mappings[kind] = { ...config, ...(mappings[kind] ?? {}) };
            });
        }
    });
    let hasEventTrigger = triggers.some(node => !NON_EVENT_TRIGGERS.includes(node.kind));
    return { mappings, recordType: hasEventTrigger ? String(recordType).toLowerCase() : '' };
}

/**
 * The defaults for a step: its config fields for a native step, `{ inputs }` for a connector action
 *
 * @method defaultsFor
 * @param {Object} source from mappingSource
 * @param {String} kind the step's kind
 * @param {Object} config the step's config (a connector action needs its connection and operation)
 * @param {Array} connections
 * @param {Array} connectors
 * @return {Object} the defaults, empty when there are none
 * @public
 */
export function defaultsFor(source, kind, config = {}, connections = [], connectors = []) {
    if (kind === 'connector_action') {
        let operation = operationOf(connections, connectors, config);
        let inputs = source?.recordType ? operation?.defaultInputs?.[source.recordType] : null;
        return isMap(inputs) && Object.keys(inputs).length ? { inputs } : {};
    }
    let mapping = source?.mappings?.[kind];
    return isMap(mapping) ? mapping : {};
}

/**
 * Fills the empty fields of a config from the defaults; a field that is set is kept
 *
 * @method fillEmpty
 * @param {Object} config
 * @param {Object} defaults
 * @return {Object} { config, count } the config with the defaults added and how many fields it filled
 * @public
 */
export function fillEmpty(config = {}, defaults = {}) {
    let result = { ...config };
    let count = 0;
    Object.entries(defaults).forEach(([name, value]) => {
        if (name === 'inputs' && isMap(value)) {
            let inputs = { ...(isMap(result.inputs) ? result.inputs : {}) };
            Object.entries(value).forEach(([input, preset]) => {
                if (isBlank(inputs[input])) {
                    inputs[input] = preset;
                    count++;
                }
            });
            result.inputs = inputs;
        } else if (isBlank(result[name])) {
            result[name] = value;
            count++;
        }
    });
    return { config: result, count };
}
