/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { connectorFields } from 'prometheus/utils/workspace/connection-form';

/**
 * The pure rules of the connection page: which status actions a status offers, the rows of the Details list and
 * the circuit as the Health box reads it.
 *
 * @module App.Workspace
 */

const STATUS_ACTIONS = {
    active: ['paused', 'disabled'],
    needs_attention: ['active', 'paused', 'disabled'],
    paused: ['active', 'disabled'],
    disabled: ['active']
};

/**
 * The statuses the head menu may set from a status, as the PATCH values
 *
 * @method statusActions
 * @param {String} status
 * @return {String[]} `active`, `paused` and `disabled`, in menu order; none for an unknown status
 */
export function statusActions(status) {
    return STATUS_ACTIONS[status] ?? [];
}

/**
 * The connector's config fields as Details rows. A connector no longer in the catalog shows the raw keys of the
 * config and of the masked credentials as labels.
 *
 * @method detailFields
 * @param {Object|undefined} connector the catalog entry
 * @param {Object} connection
 * @return {Object[]} `{ name, label, secret, kind, value, isSet }`
 */
export function detailFields(connector, connection) {
    let config = connection.config ?? {};
    let credentials = connection.credentials ?? {};
    if (connector) {
        return connectorFields(connector).map((field) => ({
            ...field,
            value: config[field.name],
            isSet: Boolean(credentials[field.name]?.isSet)
        }));
    }
    let plain = Object.keys(config).map((name) => ({ name, label: name, secret: false, kind: 'text', value: config[name], isSet: false }));
    let secrets = Object.keys(credentials).map((name) => ({ name, label: name, secret: true, kind: 'text', value: undefined, isSet: Boolean(credentials[name]?.isSet) }));
    return [...plain, ...secrets];
}

/**
 * Where the circuit is: `closed`, `open`, or `half-open` when it is open and its retry time has passed
 *
 * @method circuitView
 * @param {Object} connection
 * @param {Date} [now]
 * @return {String}
 */
export function circuitView(connection, now = new Date()) {
    if (connection.circuitState !== 'open') {
        return 'closed';
    }
    let retryAt = connection.circuitRetryAt ? new Date(/(Z|[+-]\d\d:?\d\d)$/.test(String(connection.circuitRetryAt)) ? String(connection.circuitRetryAt).replace(' ', 'T') : `${String(connection.circuitRetryAt).replace(' ', 'T')}Z`) : null;
    return retryAt && !Number.isNaN(retryAt.getTime()) && retryAt <= now ? 'half-open' : 'open';
}

/**
 * The first message of a failed save that Gaia sent, for a toast
 *
 * @method firstMessage
 * @param {Object} error the rejected save
 * @return {String|undefined}
 */
export function firstMessage(error) {
    let entries = Array.isArray(error?.errors) ? error.errors : [];
    let detail = entries.map((entry) => entry?.detail).find((text) => text && text !== 'Adapter operation failed');
    return detail ?? (typeof error?.errors === 'string' && error.errors !== 'Adapter operation failed' ? error.errors || undefined : undefined);
}
