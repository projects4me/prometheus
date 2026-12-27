/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import { allowsFanOut, conditionalPort, hasInput, hasOutcomePorts, isOptionalPort, portsOf, sortOptionalPorts } from './node-catalog';

let nextKey = 0;

/**
 * Reads a node's JSON config text; an unreadable config reads as empty
 *
 * @method parseConfig
 * @param {String} text
 * @return {Object}
 * @private
 */
export function parseConfig(text) {
    if (!text) {
        return {};
    }
    try {
        let config = JSON.parse(text);
        return config && typeof config === 'object' && !Array.isArray(config) ? config : {};
    } catch (e) {
        return {};
    }
}

/**
 * Notes the port of a saved edge as a business outcome of a connector action when it is none of the step's other
 * ports, so the graph draws it before the catalog is consulted
 *
 * @method keepOutcome
 * @param {GraphNode} node
 * @param {String} port
 * @private
 */
function keepOutcome(node, port) {
    if (node && hasOutcomePorts(node.category, node.kind) && !node.ports.includes(port)) {
        node.outcomes = [...node.outcomes, port];
    }
}

/**
 * A node of the graph being edited, with the saved record it came from, if any
 *
 * @class GraphNode
 * @namespace Prometheus.Utils.Workflow
 */
export class GraphNode {
    /**
     * @property key
     * @type String
     * @public
     */
    key = `node-${++nextKey}`;

    /**
     * The saved workflownode, null until the node is saved
     *
     * @property record
     * @type Prometheus.Models.Workflownode
     * @public
     */
    @tracked record = null;

    /**
     * @property category
     * @type String
     * @public
     */
    category;

    /**
     * @property kind
     * @type String
     * @public
     */
    kind;

    /**
     * @property name
     * @type String
     * @public
     */
    @tracked name = '';

    /**
     * @property config
     * @type Object
     * @public
     */
    @tracked config = {};

    /**
     * @property x
     * @type Number
     * @public
     */
    @tracked x = 0;

    /**
     * @property y
     * @type Number
     * @public
     */
    @tracked y = 0;

    /**
     * The error and compensate ports the user added. Gaia knows them from their edges, so they are editor state:
     * one with no edge is gone after a reload.
     *
     * @property optionalPorts
     * @type Array
     * @public
     */
    @tracked optionalPorts = [];

    /**
     * The business outcomes of the operation a connector action calls, one port each; the catalog gives them
     * when the step is applied, the saved edges when the graph loads
     *
     * @property outcomes
     * @type Array
     * @public
     */
    @tracked outcomes = [];

    /**
     * The messages of the last save that failed, empty when it saved
     *
     * @property errors
     * @type Array
     * @public
     */
    @tracked errors = [];

    constructor(attrs = {}) {
        Object.assign(this, attrs);
    }

    /**
     * The ports the kind and its config give, then the error ports and the compensate port added to the step
     *
     * @property ports
     * @type Array
     * @public
     */
    get ports() {
        let base = portsOf(this.category, this.kind, this.config, this.outcomes);
        return [...base, ...sortOptionalPorts(this.optionalPorts).filter(port => !base.includes(port))];
    }

    /**
     * @property hasInput
     * @type Boolean
     * @public
     */
    get hasInput() {
        return hasInput(this.category);
    }
}

/**
 * An edge of the graph being edited, from an output port of one node to another node
 *
 * @class GraphEdge
 * @namespace Prometheus.Utils.Workflow
 */
export class GraphEdge {
    /**
     * @property key
     * @type String
     * @public
     */
    key = `edge-${++nextKey}`;

    /**
     * The saved workflowedge, null until the edge is saved
     *
     * @property record
     * @type Prometheus.Models.Workflowedge
     * @public
     */
    @tracked record = null;

    /**
     * @property from
     * @type GraphNode
     * @public
     */
    from;

    /**
     * @property port
     * @type String
     * @public
     */
    port;

    /**
     * @property to
     * @type GraphNode
     * @public
     */
    to;

    /**
     * The messages of the last save that failed, empty when it saved
     *
     * @property errors
     * @type Array
     * @public
     */
    @tracked errors = [];

    constructor(attrs = {}) {
        Object.assign(this, attrs);
    }
}

/**
 * The graph of a workflow while it is edited: its nodes and edges, and the saved records the user removed.
 * It knows the shape of a graph only; Gaia validates the workflow rules on save.
 *
 * @class WorkflowGraph
 * @namespace Prometheus.Utils.Workflow
 */
export default class WorkflowGraph {
    /**
     * @property nodes
     * @type Array
     * @public
     */
    @tracked nodes = [];

    /**
     * @property edges
     * @type Array
     * @public
     */
    @tracked edges = [];

    /**
     * Saved nodes and edges the user removed, to delete on save
     *
     * @property removedRecords
     * @type Array
     * @public
     */
    @tracked removedRecords = [];

    /**
     * Whether the graph differs from what is saved: a node or edge not saved yet, a removal not deleted yet,
     * or a node whose saved record has other values
     *
     * @property hasUnsavedChanges
     * @type Boolean
     * @public
     */
    get hasUnsavedChanges() {
        return this.removedRecords.length > 0
            || this.edges.some(edge => !edge.record)
            || this.nodes.some(node => !node.record
                || (node.record.name ?? '') !== node.name
                || JSON.stringify(parseConfig(node.record.config)) !== JSON.stringify(node.config ?? {})
                || (Number(node.record.positionX) || 0) !== node.x
                || (Number(node.record.positionY) || 0) !== node.y);
    }

    /**
     * Builds the graph of saved workflownode and workflowedge records
     *
     * @method fromRecords
     * @param {Array} nodeRecords
     * @param {Array} edgeRecords
     * @return {WorkflowGraph}
     * @static
     */
    static fromRecords(nodeRecords = [], edgeRecords = []) {
        let graph = new WorkflowGraph();
        graph.nodes = nodeRecords.map(record => new GraphNode({
            record,
            category: record.category,
            kind: record.kind,
            name: record.name ?? '',
            config: parseConfig(record.config),
            x: Number(record.positionX) || 0,
            y: Number(record.positionY) || 0
        }));
        let byId = new Map(graph.nodes.map(node => [String(node.record.id), node]));
        edgeRecords.forEach(record => {
            let node = byId.get(String(record.fromNodeId));
            if (node && isOptionalPort(record.fromPort) && !node.optionalPorts.includes(record.fromPort)) {
                node.optionalPorts = [...node.optionalPorts, record.fromPort];
            }
            keepOutcome(node, record.fromPort);
        });
        graph.edges = edgeRecords
            .filter(record => byId.has(String(record.fromNodeId)) && byId.has(String(record.toNodeId)))
            .map(record => new GraphEdge({
                record,
                from: byId.get(String(record.fromNodeId)),
                port: record.fromPort,
                to: byId.get(String(record.toNodeId))
            }));
        return graph;
    }

    /**
     * Builds a read-only graph from the snapshot of a published version (no saved records)
     *
     * @method fromSnapshot
     * @param {Object} snapshot a workflowversion's graph { nodes, edges }
     * @return {WorkflowGraph}
     * @static
     */
    static fromSnapshot(snapshot) {
        let graph = new WorkflowGraph();
        graph.nodes = (snapshot?.nodes ?? []).map(node => new GraphNode({
            category: node.category,
            kind: node.kind,
            name: node.name ?? '',
            config: node.config && typeof node.config === 'object' ? node.config : parseConfig(node.config),
            x: Number(node.positionX) || 0,
            y: Number(node.positionY) || 0,
            snapshotId: String(node.id)
        }));
        let byId = new Map(graph.nodes.map(node => [node.snapshotId, node]));
        graph.edges = (snapshot?.edges ?? [])
            .filter(edge => byId.has(String(edge.fromNodeId)) && byId.has(String(edge.toNodeId)))
            .map(edge => new GraphEdge({
                port: edge.fromPort,
                from: byId.get(String(edge.fromNodeId)),
                to: byId.get(String(edge.toNodeId))
            }));
        graph.edges.forEach(edge => keepOutcome(edge.from, edge.port));
        return graph;
    }

    /**
     * Adds a node of a kind at a canvas point
     *
     * @method addNode
     * @param {String} category
     * @param {String} kind
     * @param {Number} x
     * @param {Number} y
     * @return {GraphNode}
     * @public
     */
    addNode(category, kind, x, y) {
        let node = new GraphNode({ category, kind, x: Math.round(x), y: Math.round(y) });
        this.nodes = [...this.nodes, node];
        return node;
    }

    /**
     * @method moveNode
     * @param {GraphNode} node
     * @param {Number} x
     * @param {Number} y
     * @public
     */
    moveNode(node, x, y) {
        node.x = Math.round(x);
        node.y = Math.round(y);
    }

    /**
     * Applies a step's name and settings; connections from ports the new settings no longer offer, such as a
     * removed switch case, are removed
     *
     * @method updateNode
     * @param {GraphNode} node
     * @param {String} name
     * @param {Object} config
     * @param {Array} optionalPorts the error and compensate ports the step keeps
     * @param {Array} outcomes the business outcomes of the operation a connector action calls
     * @public
     */
    updateNode(node, name, config, optionalPorts = node.optionalPorts, outcomes = node.outcomes) {
        node.name = name ?? '';
        node.config = config ?? {};
        node.outcomes = outcomes;
        node.optionalPorts = sortOptionalPorts(optionalPorts);
        node.errors = [];
        let ports = node.ports;
        this.edges.filter(edge => edge.from === node && !ports.includes(edge.port)).forEach(edge => this.removeEdge(edge));
    }

    /**
     * Whether applying these settings would drop a connection silently: the port that exists only while a setting
     * is set (the ask-user timeout) is gone with the setting but still has an edge
     *
     * @method refusedPort
     * @param {GraphNode} node
     * @param {Object} config
     * @param {Array} optionalPorts the error and compensate ports the draft keeps
     * @return {String} the port, or undefined
     * @public
     */
    refusedPort(node, config, optionalPorts = node.optionalPorts) {
        let dropped = this.edges.find(edge => edge.from === node && isOptionalPort(edge.port) && !optionalPorts.includes(edge.port));
        if (dropped) {
            return dropped.port;
        }
        let conditional = conditionalPort(node.category, node.kind);
        if (!conditional || portsOf(node.category, node.kind, config).includes(conditional.port)) {
            return undefined;
        }
        return this.edgeFrom(node, conditional.port) ? conditional.port : undefined;
    }

    /**
     * Removes a node and the edges that touch it
     *
     * @method removeNode
     * @param {GraphNode} node
     * @public
     */
    removeNode(node) {
        this.edges.filter(edge => edge.from === node || edge.to === node).forEach(edge => this.removeEdge(edge));
        this.nodes = this.nodes.filter(other => other !== node);
        this._forget(node);
    }

    /**
     * Connects an output port of one node to another node. A port leads to one node, so an earlier edge from
     * the same port is replaced, except at the port of a parallel split, which takes several. Returns null when the
     * connection can't be drawn, including a second edge to the same step from a split.
     *
     * @method connect
     * @param {GraphNode} from
     * @param {String} port
     * @param {GraphNode} to
     * @return {GraphEdge}
     * @public
     */
    connect(from, port, to) {
        if (!from || !to || from === to || !to.hasInput || !from.ports.includes(port)) {
            return null;
        }
        let existing = this.edgeFrom(from, port);
        if (allowsFanOut(from.category, from.kind, port)) {
            existing = this.edges.find(edge => edge.from === from && edge.port === port && edge.to === to);
            if (existing) {
                return null;
            }
        } else if (existing && existing.to === to) {
            return existing;
        } else if (existing) {
            this.removeEdge(existing);
        }
        let edge = new GraphEdge({ from, port, to });
        this.edges = [...this.edges, edge];
        return edge;
    }

    /**
     * @method removeEdge
     * @param {GraphEdge} edge
     * @public
     */
    removeEdge(edge) {
        this.edges = this.edges.filter(other => other !== edge);
        this._forget(edge);
    }

    /**
     * The edge that leaves a node from a port
     *
     * @method edgeFrom
     * @param {GraphNode} node
     * @param {String} port
     * @return {GraphEdge}
     * @public
     */
    edgeFrom(node, port) {
        return this.edges.find(edge => edge.from === node && edge.port === port);
    }

    /**
     * Keeps the saved record of a removed node or edge, to delete it on save
     *
     * @method _forget
     * @param {GraphNode|GraphEdge} item
     * @private
     */
    _forget(item) {
        if (item.record) {
            this.removedRecords = [...this.removedRecords, item.record];
        }
    }
}
