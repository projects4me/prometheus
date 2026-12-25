/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Compares two workflow graph snapshots (the shape of a workflowversion's `graph`) by node and edge id and
 * lists what changed, as a change list. Positions only count as "moved".
 *
 * @class VersionDiff
 * @namespace Prometheus.Utils.Workflow
 */

function stable(value) {
    if (Array.isArray(value)) {
        return `[${value.map(stable).join(',')}]`;
    }
    if (value && typeof value === 'object') {
        return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value === undefined ? null : value);
}

function same(a, b) {
    return stable(a) === stable(b);
}

function index(items) {
    return new Map((items ?? []).map(item => [String(item.id), item]));
}

function stepOf(node) {
    return { id: String(node.id), category: node.category, kind: node.kind, name: node.name || null };
}

function configOf(node) {
    return node.config && typeof node.config === 'object' ? node.config : {};
}

function changesOf(from, to) {
    let changes = [];
    if ((from.name || null) !== (to.name || null)) {
        changes.push({ field: 'name', key: 'name', from: from.name || null, to: to.name || null });
    }
    if (from.kind !== to.kind) {
        changes.push({ field: 'kind', key: 'kind', from: from.kind, to: to.kind });
    }
    let before = configOf(from);
    let after = configOf(to);
    let keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
    keys.forEach(key => {
        if (!same(before[key], after[key])) {
            changes.push({ field: 'config', key, from: before[key] ?? null, to: after[key] ?? null });
        }
    });
    return changes;
}

function connectionOf(edge, nodes) {
    let step = id => {
        let node = nodes.get(String(id));
        return node ? stepOf(node) : { id: String(id), category: null, kind: null, name: null };
    };
    return { id: String(edge.id), port: edge.fromPort, from: step(edge.fromNodeId), to: step(edge.toNodeId) };
}

function sameEdge(a, b) {
    return String(a.fromNodeId) === String(b.fromNodeId) && a.fromPort === b.fromPort && String(a.toNodeId) === String(b.toNodeId);
}

/**
 * The change list from one snapshot to another
 *
 * @method diffVersions
 * @param {Object} from snapshot { nodes, edges }
 * @param {Object} to snapshot { nodes, edges }
 * @return {Object} { steps: { added, removed, changed }, moved, connections: { added, removed }, isEmpty };
 *  added and removed steps are { id, category, kind, name }, changed ones add `changes` [{ field, key, from, to }];
 *  connections are { id, port, from, to } with the step on each end, taken from the snapshot they belong to
 * @public
 */
export function diffVersions(from, to) {
    let fromNodes = index(from?.nodes);
    let toNodes = index(to?.nodes);
    let steps = { added: [], removed: [], changed: [] };
    let moved = 0;

    toNodes.forEach((node, id) => {
        let old = fromNodes.get(id);
        if (!old) {
            steps.added.push(stepOf(node));
            return;
        }
        let changes = changesOf(old, node);
        if (changes.length) {
            steps.changed.push({ ...stepOf(node), changes });
        } else if ((Number(old.positionX) || 0) !== (Number(node.positionX) || 0) || (Number(old.positionY) || 0) !== (Number(node.positionY) || 0)) {
            moved += 1;
        }
    });
    fromNodes.forEach((node, id) => {
        if (!toNodes.has(id)) {
            steps.removed.push(stepOf(node));
        }
    });

    let fromEdges = index(from?.edges);
    let toEdges = index(to?.edges);
    let connections = { added: [], removed: [] };
    toEdges.forEach((edge, id) => {
        let old = fromEdges.get(id);
        if (!old || !sameEdge(old, edge)) {
            connections.added.push(connectionOf(edge, toNodes));
        }
    });
    fromEdges.forEach((edge, id) => {
        let next = toEdges.get(id);
        if (!next || !sameEdge(edge, next)) {
            connections.removed.push(connectionOf(edge, fromNodes));
        }
    });

    let isEmpty = !steps.added.length && !steps.removed.length && !steps.changed.length && !connections.added.length && !connections.removed.length;
    return { steps, moved, connections, isEmpty };
}
