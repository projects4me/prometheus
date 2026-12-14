/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { parseConfig } from './graph';

function sortKeys(value) {
    if (Array.isArray(value)) {
        return value.map(sortKeys);
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortKeys(value[key])]));
    }
    return value;
}

function byId(a, b) {
    return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
}

/**
 * Builds the snapshot of a workflow's saved draft in the shape of a workflowversion's graph, nodes and edges
 * sorted by id, so two snapshots can be compared as JSON.
 *
 * @method draftSnapshot
 * @param {Array} nodeRecords saved workflownode records
 * @param {Array} edgeRecords saved workflowedge records
 * @return {Object} { nodes, edges }
 * @public
 */
export function draftSnapshot(nodeRecords = [], edgeRecords = []) {
    let nodes = nodeRecords.map(record => ({
        id: String(record.id),
        category: record.category,
        kind: record.kind,
        name: record.name ?? null,
        config: sortKeys(parseConfig(record.config)),
        positionX: Number(record.positionX) || 0,
        positionY: Number(record.positionY) || 0
    }));
    let edges = edgeRecords.map(record => ({
        id: String(record.id),
        fromNodeId: String(record.fromNodeId),
        fromPort: record.fromPort,
        toNodeId: String(record.toNodeId)
    }));
    return { nodes: nodes.sort(byId), edges: edges.sort(byId) };
}

/**
 * Normalises a version's graph (ids as text, name empty as null, sorted) for comparing it with a draft snapshot
 *
 * @method normaliseSnapshot
 * @param {Object} graph a workflowversion's graph
 * @return {Object} { nodes, edges }
 * @public
 */
export function normaliseSnapshot(graph) {
    let nodes = (graph?.nodes ?? []).map(node => ({
        id: String(node.id),
        category: node.category,
        kind: node.kind,
        name: node.name ?? null,
        config: sortKeys(node.config ?? {}),
        positionX: Number(node.positionX) || 0,
        positionY: Number(node.positionY) || 0
    }));
    let edges = (graph?.edges ?? []).map(edge => ({
        id: String(edge.id),
        fromNodeId: String(edge.fromNodeId),
        fromPort: edge.fromPort,
        toNodeId: String(edge.toNodeId)
    }));
    return { nodes: nodes.sort(byId), edges: edges.sort(byId) };
}
