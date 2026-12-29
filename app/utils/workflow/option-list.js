/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { isExpression } from 'prometheus/utils/workflow/value-map';

/**
 * The pure rules of a field's remote choices: which other inputs a field waits for, the context Gaia is asked with,
 * and the key results are cached by.
 *
 * @module App.Workflow
 */

const PATH_VALUE = /^\{[^{}\s]+\}$/;

/**
 * The names of the inputs a field depends on, from its `x-options.dependsOn` (a name or a list of names)
 *
 * @method dependencyNames
 * @param {Array|String|null} dependsOn
 * @return {String[]}
 */
export function dependencyNames(dependsOn) {
    let list = Array.isArray(dependsOn) ? dependsOn : dependsOn ? [dependsOn] : [];
    return list.map(String).filter(Boolean);
}

/**
 * The fixed text of an input, or null when it is empty, a `{path}` from the trigger or an expression: only a
 * fixed value can be sent to Gaia before the workflow runs
 *
 * @method fixedValueOf
 * @param {*} value
 * @return {String|null}
 */
export function fixedValueOf(value) {
    if (value === undefined || value === null || isExpression(value) || typeof value === 'object') {
        return null;
    }
    let text = String(value).trim();
    return text === '' || PATH_VALUE.test(text) ? null : text;
}

/**
 * What a field's request needs from the other inputs
 *
 * @method contextOf
 * @param {Array|String|null} dependsOn
 * @param {Object} inputs the step's inputs, name => value
 * @return {Object} `{ context, missing }`: the fixed values by name, and the names that have none
 */
export function contextOf(dependsOn, inputs = {}) {
    let context = {};
    let missing = [];
    dependencyNames(dependsOn).forEach(name => {
        let value = fixedValueOf(inputs?.[name]);
        if (value === null) {
            missing.push(name);
        } else {
            context[name] = value;
        }
    });
    return { context, missing };
}

/**
 * The key a result is cached by: the same connection, operation, field and context share one
 *
 * @method cacheKey
 * @param {String} connectionId
 * @param {String} operation
 * @param {String} field
 * @param {Object} context
 * @return {String}
 */
export function cacheKey(connectionId, operation, field, context = {}) {
    let sorted = Object.keys(context).sort().map(name => [name, context[name]]);
    return JSON.stringify([String(connectionId), operation, field, sorted]);
}

/**
 * The options of a stored list as [{ label, value }]: an entry without a label shows its value
 *
 * @method choicesOf
 * @param {Array} options
 * @return {Array}
 */
export function choicesOf(options) {
    return (Array.isArray(options) ? options : [])
        .filter(entry => entry && entry.value !== undefined && entry.value !== null)
        .map(entry => ({ value: String(entry.value), label: String(entry.label ?? entry.value) }));
}
