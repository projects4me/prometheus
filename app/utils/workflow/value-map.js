/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import validate from 'prometheus/utils/transform/validate';
import { CATALOG_VERSION } from 'prometheus/utils/transform/catalog';

/**
 * The value map of a connector action input: a table that turns a trigger field's value into the remote system's
 * value, saved as the `valueMap` expression of the Transform language (Transform D-013) inside `{ expr: tree }`:
 *
 *     { expr: { valueMap: [ { field: 'issue.type' }, { a: 'x', b: 'y' }, 'fallback' ] } }
 *
 * The table is an object of our value => their value. A one-key object would read as a function call, so a table
 * of fewer than two rows is written `{ object: { ... } }` (Transform D-002). The default is the third argument and
 * left out when it is empty.
 *
 * @class ValueMap
 * @namespace Prometheus.Utils.Workflow
 */

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * The expression tree of a value map
 *
 * @method buildValueMap
 * @param {Object} map `{ source, rows: [{ from, to }], fallback }`
 * @return {Object} `{ expr: tree }`, or '' while no source field is picked
 * @public
 */
export function buildValueMap({ source = '', rows = [], fallback = '' } = {}) {
    if (String(source) === '') {
        return '';
    }
    let table = Object.fromEntries(rows
        .filter(row => String(row?.from ?? '') !== '')
        .map(row => [String(row.from), String(row.to ?? '')]));
    let args = [{ field: String(source) }, Object.keys(table).length > 1 ? table : { object: table }];
    if (String(fallback ?? '') !== '') {
        args.push(String(fallback));
    }
    return { expr: { valueMap: args } };
}

/**
 * The map an input value holds, when it is one this util builds
 *
 * @method readValueMap
 * @param {*} value the saved input value
 * @return {Object} `{ source, rows, fallback }`, or null for anything else (a string, a hand-written tree)
 * @public
 */
export function readValueMap(value) {
    let args = isObject(value) && Object.keys(value).length === 1 ? value.expr?.valueMap : null;
    if (!Array.isArray(args) || args.length < 2 || args.length > 3) {
        return null;
    }
    let [source, table, fallback] = args;
    if (!isObject(source) || Object.keys(source).length !== 1 || typeof source.field !== 'string') {
        return null;
    }
    let pairs = isObject(table) && Object.keys(table).length === 1 && isObject(table.object) ? table.object : table;
    if (!isObject(pairs) || (pairs === table && Object.keys(table).length === 1) || args.length === 3 && typeof fallback !== 'string') {
        return null;
    }
    if (!Object.values(pairs).every(entry => typeof entry === 'string')) {
        return null;
    }
    return {
        source: source.field,
        rows: Object.entries(pairs).map(([from, to]) => ({ from, to })),
        fallback: fallback ?? ''
    };
}

/**
 * Whether a value is an expression tree (`{ expr }`), however it was written
 *
 * @method isExpression
 * @param {*} value
 * @return {Boolean}
 * @public
 */
export function isExpression(value) {
    return isObject(value) && 'expr' in value;
}

/**
 * Whether a value is an expression the value-map table can't read back, shown as a custom expression and kept as it is
 *
 * @method isCustomExpression
 * @param {*} value
 * @return {Boolean}
 * @public
 */
export function isCustomExpression(value) {
    return isExpression(value) && readValueMap(value) === null;
}

/**
 * The first of our values that two rows use, or null
 *
 * @method duplicateFrom
 * @param {Array} rows
 * @return {String}
 * @public
 */
export function duplicateFrom(rows = []) {
    let seen = new Set();
    for (let row of rows) {
        let key = String(row?.from ?? '');
        if (key === '') {
            continue;
        }
        if (seen.has(key)) {
            return key;
        }
        seen.add(key);
    }
    return null;
}

/**
 * Checks the tree against the Transform language
 *
 * @method treeError
 * @param {Object} value `{ expr: tree }`
 * @return {String} the validator's message, or null when the tree is valid
 * @public
 */
export function treeError(value) {
    try {
        validate(value.expr, CATALOG_VERSION);
        return null;
    } catch (error) {
        return error?.message ?? String(error);
    }
}
