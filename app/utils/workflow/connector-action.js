/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { findConnector } from 'prometheus/utils/workspace/integrations';

/**
 * What a connector action step takes from the connector catalog: the operations of the picked connection's
 * connector, the input fields of an operation and its business outcomes.
 *
 * @class ConnectorAction
 * @namespace Prometheus.Utils.Workflow
 */

// ports a step has of its own; an outcome of the same name would collide with them
const RESERVED_PORTS = ['done', 'error', 'compensate', 'timeout'];

/**
 * The operations the connector of the named connection declares
 *
 * @method operationsOf
 * @param {Array} connections the workspace's Integrationconnection records
 * @param {Array} connectors the Integrationconnector records
 * @param {String} connectionName the connection's name, as the step stores it
 * @return {Array} [{ name, inputSchema, businessOutcomes, ... }]
 * @public
 */
export function operationsOf(connections = [], connectors = [], connectionName = '') {
    let connection = connections.find(entry => entry.name === connectionName);
    let connector = connection ? findConnector(connectors, connection) : null;
    return Array.isArray(connector?.operations) ? connector.operations : [];
}

/**
 * The operation a step config names, if its connection and connector still declare it
 *
 * @method operationOf
 * @param {Array} connections
 * @param {Array} connectors
 * @param {Object} config the step's config, `{ connection, operation }`
 * @return {Object} the operation, or undefined
 * @public
 */
export function operationOf(connections, connectors, config = {}) {
    return operationsOf(connections, connectors, config?.connection).find(operation => operation.name === config?.operation);
}

/**
 * The names of the input fields of an operation, from its input schema's `properties`
 *
 * @method inputNamesOf
 * @param {Object} operation
 * @return {Array}
 * @public
 */
export function inputNamesOf(operation) {
    let properties = operation?.inputSchema?.properties;
    return properties && typeof properties === 'object' ? Object.keys(properties) : [];
}

/**
 * The input properties of an operation, in schema order, with what the editor needs to draw a row for each
 *
 * @method inputsOf
 * @param {Object} operation
 * @return {Array} [{ name, title, description, type, required, hasOptions, choices, dependsOn }]
 * @public
 */
export function inputsOf(operation) {
    let schema = operation?.inputSchema ?? {};
    let required = Array.isArray(schema.required) ? schema.required : [];
    return inputNamesOf(operation).map(name => {
        let property = schema.properties[name] ?? {};
        let options = property['x-options'];
        return {
            name,
            title: property.title || name,
            description: property.description ?? '',
            type: property.type ?? 'string',
            required: required.includes(name) || property.required === true,
            hasOptions: Boolean(options),
            choices: Array.isArray(property.enum) ? property.enum.map(String) : [],
            dependsOn: options?.dependsOn ?? null
        };
    });
}

/**
 * The names of the required inputs of an operation that a step's inputs leave empty
 *
 * @method missingInputsOf
 * @param {Object} operation
 * @param {Object} values the step's inputs, name => value
 * @return {Array}
 * @public
 */
export function missingInputsOf(operation, values = {}) {
    return inputsOf(operation)
        .filter(({ name, required }) => required && String(values?.[name] ?? '').trim() === '')
        .map(({ name }) => name);
}

/**
 * The business outcomes an operation declares, one output port each
 *
 * @method outcomesOf
 * @param {Object} operation
 * @return {Array}
 * @public
 */
export function outcomesOf(operation) {
    let names = Array.isArray(operation?.businessOutcomes) ? operation.businessOutcomes.map(String) : [];
    return [...new Set(names)].filter(name => !RESERVED_PORTS.includes(name));
}
