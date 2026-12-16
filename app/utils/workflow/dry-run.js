/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { normalizeSteps, parseJson } from 'prometheus/utils/workflow/run-trace';

/**
 * The id Gaia knows a graph node by: the record id of a draft node, the snapshot id of a version's node
 *
 * @method nodeKey
 * @param {GraphNode} node
 * @return {String}
 * @public
 */
export function nodeKey(node) {
    let id = node.record?.id ?? node.snapshotId;
    return id ? String(id) : null;
}

/**
 * The steps of a graph that wait in a real run (actors and timers) and the ports each can take, in graph order;
 * unsaved nodes are left out, Gaia doesn't know them
 *
 * @method waitingSteps
 * @param {WorkflowGraph} graph
 * @return {Array} of { id, name, kind, ports }
 * @public
 */
export function waitingSteps(graph) {
    return (graph?.nodes ?? [])
        .filter(node => (node.category === 'actor' || node.category === 'timer') && nodeKey(node))
        .map(node => ({ id: nodeKey(node), name: node.name || node.kind, kind: node.kind, ports: node.ports }));
}

/**
 * Reads the result of a finished dry run: the steps in order (with their branch when the run split), the nodes of
 * the path and the validation errors
 *
 * @method readResult
 * @param {String|Object} raw the result attribute of the workflowdryrun
 * @return {Object} { steps, path, validationErrors }
 * @public
 */
export function readResult(raw) {
    let result = parseJson(raw);
    let rawSteps = result.steps ?? [];
    let steps = normalizeSteps(rawSteps);
    let tokens = [...new Set(steps.map(step => step.tokenId).filter(Boolean))];
    steps.forEach(step => {
        step.branch = tokens.length > 1 && step.tokenId ? tokens.indexOf(step.tokenId) + 1 : null;
        step.effect = step.effect && typeof step.effect === 'object' ? step.effect : null;
        step.changes = changesOf(step.effect);
        step.request = requestOf(step.effect);
        step.effectText = step.effect && !step.changes.length && !step.request ? JSON.stringify(step.effect, null, 2) : null;
        step.cost = costOf(rawSteps.find(entry => String(entry.sequence) === String(step.sequence))?.cost);
    });
    return {
        steps,
        egress: egressOf(result.egress),
        reportsEgress: Array.isArray(result.egress),
        cost: costOf(result.cost),
        path: (result.path ?? []).map(String),
        validationErrors: (result.validationErrors ?? []).map(error => (typeof error === 'string' ? error : (error?.message ?? JSON.stringify(error))))
    };
}

/**
 * The external request a connector step would send, null for any other effect
 *
 * @method requestOf
 * @param {Object} effect
 * @return {Object} { connector, operation, method, url, headersText, bodyText }
 * @private
 */
function requestOf(effect) {
    let request = effect?.request;
    if (!request || typeof request !== 'object') {
        return null;
    }
    let text = value => (value === undefined || value === null || value === '' ? null : typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    return {
        connector: effect.connector ?? null,
        operation: effect.operation ?? null,
        method: request.method ?? null,
        url: request.url ?? null,
        headersText: text(request.headers),
        bodyText: text(request.body)
    };
}

/**
 * The egress report: per external request, the fields that would leave; null for a result that does not report one
 *
 * @method egressOf
 * @param {Array} raw
 * @return {Array} null when the result carries no egress report
 * @private
 */
function egressOf(raw) {
    if (!Array.isArray(raw)) {
        return null;
    }
    return raw.filter(entry => entry && typeof entry === 'object').map(entry => ({
        stepId: String(entry.stepId ?? ''),
        connector: entry.connector ?? null,
        operation: entry.operation ?? null,
        fields: (Array.isArray(entry.fields) ? entry.fields : []).filter(field => field && typeof field === 'object').map(field => ({ path: String(field.path), value: format(field.value) }))
    }));
}

/**
 * A measured cost, null when the result has none (a result from before costs were reported)
 *
 * @method costOf
 * @param {Object} raw
 * @return {Object} { durationMs, dbWrites, externalCalls, payloadBytes }
 * @private
 */
function costOf(raw) {
    if (!raw || typeof raw !== 'object') {
        return null;
    }
    return {
        durationMs: Number(raw.durationMs) || 0,
        dbWrites: Number(raw.dbWrites) || 0,
        externalCalls: Number(raw.externalCalls) || 0,
        payloadBytes: Number(raw.payloadBytes) || 0
    };
}

/**
 * The fields an internal write would change, as { field, from, to } rows; empty for any other effect
 *
 * @method changesOf
 * @param {Object} effect
 * @return {Array}
 * @private
 */
function changesOf(effect) {
    let change = effect?.change;
    let fields = change?.changes ?? change?.fields;
    if (!fields || typeof fields !== 'object') {
        return [];
    }
    return Object.entries(fields).map(([field, value]) => {
        let pair = value && typeof value === 'object' && ('to' in value || 'new' in value);
        return {
            field,
            from: format(pair ? (value.from ?? value.old) : change.before?.[field]),
            to: format(pair ? (value.to ?? value.new) : value)
        };
    });
}

/**
 * @method format
 * @param {*} value
 * @return {String}
 * @private
 */
function format(value) {
    if (value === undefined || value === null || value === '') {
        return '—';
    }
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
}
