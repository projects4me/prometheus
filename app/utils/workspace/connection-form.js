/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The pure rules of the New connection form: which connectors the catalog offers, what the form starts with, how its
 * values become the `config` and `credentials` of the connection, and how Gaia's 422 errors map back to fields.
 *
 * @module App.Workspace
 */

/**
 * The connectors the catalog offers: the latest version of each key
 *
 * @method offeredConnectors
 * @param {Object[]} connectors the catalog
 * @return {Object[]}
 */
export function offeredConnectors(connectors = []) {
    return connectors.filter((connector) => connector.latest !== false);
}

/**
 * The fields of a connector in its own order, with their input kind
 *
 * @method connectorFields
 * @param {Object} connector
 * @return {Object[]} `{ name, label, type, required, secret, kind }`, kind being text, number, textarea or switch
 */
export function connectorFields(connector) {
    return (connector?.configFields ?? []).map((field) => {
        let kind = 'text';
        if (field.type === 'text') {
            kind = 'textarea';
        } else if (field.type === 'int') {
            kind = 'number';
        } else if (field.type === 'bool') {
            kind = 'switch';
        }
        return { ...field, kind };
    });
}

/**
 * Whether the connector has inbound triggers, so its connection has a webhook
 *
 * @method hasTriggers
 * @param {Object} connector
 * @return {Boolean}
 */
export function hasTriggers(connector) {
    return (connector?.triggers ?? []).length > 0;
}

/**
 * The values a form starts with: the connector's name and an empty value for every field
 *
 * @method initialValues
 * @param {Object} connector
 * @return {Object} `{ name, fields: { <field>: '' | false } }`
 */
export function initialValues(connector) {
    let fields = {};
    connectorFields(connector).forEach((field) => {
        fields[field.name] = field.kind === 'switch' ? false : '';
    });
    return { name: connector?.name ?? '', fields };
}

function isBlank(value) {
    return value === '' || value === null || value === undefined;
}

/**
 * The `config` and `credentials` of the connection: plain fields to config, secret ones to credentials. Blank
 * optional fields are left out; numbers are sent as numbers.
 *
 * @method buildPayload
 * @param {Object} connector
 * @param {Object} fields the field values by name
 * @return {Object} `{ config, credentials }`
 */
export function buildPayload(connector, fields = {}) {
    let config = {};
    let credentials = {};
    connectorFields(connector).forEach((field) => {
        let value = fields[field.name];
        if (field.kind !== 'switch' && isBlank(value)) {
            return;
        }
        if (field.kind === 'number') {
            value = Number.isFinite(Number(value)) ? Number(value) : value;
        }
        (field.secret ? credentials : config)[field.name] = value;
    });
    return { config, credentials };
}

/**
 * The required fields left empty, by error key (`name`, `config.<field>`, `credentials.<field>`)
 *
 * @method missingRequired
 * @param {Object} connector
 * @param {Object} values `{ name, fields }`
 * @return {String[]}
 */
export function missingRequired(connector, values) {
    let missing = [];
    if (isBlank(String(values.name ?? '').trim())) {
        missing.push('name');
    }
    connectorFields(connector).forEach((field) => {
        if (field.required && field.kind !== 'switch' && isBlank(values.fields?.[field.name])) {
            missing.push(`${field.secret ? 'credentials' : 'config'}.${field.name}`);
        }
    });
    return missing;
}

const MESSAGE_FIELDS = [
    [/^config needs the field (\w+)\./, 'config'],
    [/^config field (\w+) must /, 'config'],
    [/^credentials needs the secret (\w+)\./, 'credentials']
];

/**
 * The form field a Gaia message is about, as `name`, `config.<field>` or `credentials.<field>`; Gaia's 422 carries
 * plain messages (the adapter drops any pointer), so it reads them by their wording.
 *
 * @method fieldOfMessage
 * @param {String} message
 * @return {String|null} null when the message belongs to no single field
 */
export function fieldOfMessage(message) {
    for (let [pattern, group] of MESSAGE_FIELDS) {
        let match = pattern.exec(message);
        if (match) {
            return `${group}.${match[1]}`;
        }
    }
    return /^(the )?name\b/i.test(message) ? 'name' : null;
}

/**
 * Splits the errors of a failed save into messages for fields and messages for the form
 *
 * @method sortErrors
 * @param {Object} error the rejected save
 * @return {Object} `{ fields: { <key>: message }, general: String[], forbidden: Boolean }`
 */
export function sortErrors(error) {
    let fields = {};
    let general = [];
    let entries = Array.isArray(error?.errors) ? error.errors : [];
    entries.forEach((entry) => {
        let detail = entry?.detail;
        if (!detail || detail === 'Adapter operation failed') {
            return;
        }
        let key = fieldOfMessage(detail);
        if (key) {
            fields[key] = fields[key] ?? detail;
        } else {
            general.push(detail);
        }
    });
    if (typeof error?.errors === 'string' && error.errors && error.errors !== 'Adapter operation failed') {
        general.push(error.errors);
    }
    let forbidden = error?.statusCode === 403 || entries.some((entry) => String(entry?.status) === '403');
    return { fields, general, forbidden };
}

/**
 * The full webhook URL from the host and the relative path Gaia returns
 *
 * @method webhookUrl
 * @param {String} host
 * @param {String} path
 * @return {String}
 */
export function webhookUrl(host, path) {
    return `${String(host ?? '').replace(/\/$/, '')}${path ?? ''}`;
}
