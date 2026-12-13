/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The size of a node on the workflow canvas and where its ports sit, so the node and the edges drawn
 * between nodes agree. Points are in canvas units, before pan and zoom.
 *
 * @class NodeGeometry
 * @namespace Prometheus.Utils.Workflow
 */

/**
 * @property NODE_WIDTH
 * @type Number
 * @public
 */
export const NODE_WIDTH = 200;

/**
 * The height of the node header, which holds the name and the input port
 *
 * @property HEADER_HEIGHT
 * @type Number
 * @public
 */
export const HEADER_HEIGHT = 40;

/**
 * The height of one output port row
 *
 * @property PORT_HEIGHT
 * @type Number
 * @public
 */
export const PORT_HEIGHT = 22;

/**
 * The coloured top border of a node
 *
 * @property NODE_BORDER_TOP
 * @type Number
 * @public
 */
export const NODE_BORDER_TOP = 3;

/**
 * The space above and below the output port rows
 *
 * @property PORTS_MARGIN
 * @type Number
 * @public
 */
export const PORTS_MARGIN = 4;

/**
 * The height of a node with this many output ports, borders included
 *
 * @method nodeHeight
 * @param {Number} portCount
 * @return {Number}
 * @public
 */
export function nodeHeight(portCount) {
    return NODE_BORDER_TOP + HEADER_HEIGHT + Math.max(portCount, 1) * PORT_HEIGHT + 2 * PORTS_MARGIN + 1;
}

/**
 * Where edges arrive at a node
 *
 * @method inputPoint
 * @param {Object} node with x and y
 * @return {Object} x and y
 * @public
 */
export function inputPoint(node) {
    return { x: node.x, y: node.y + NODE_BORDER_TOP + HEADER_HEIGHT / 2 };
}

/**
 * Where edges leave a node from its output port at this index
 *
 * @method outputPoint
 * @param {Object} node with x and y
 * @param {Number} index
 * @return {Object} x and y
 * @public
 */
export function outputPoint(node, index) {
    return { x: node.x + NODE_WIDTH, y: node.y + NODE_BORDER_TOP + HEADER_HEIGHT + PORTS_MARGIN + index * PORT_HEIGHT + PORT_HEIGHT / 2 };
}

/**
 * The distance an edge keeps running straight out of a port and into a port before it turns
 *
 * @property EDGE_STUB
 * @type Number
 * @public
 */
export const EDGE_STUB = 20;

/**
 * The SVG path of an edge between two points, drawn with horizontal and vertical segments only. It leaves to
 * the right and arrives from the left, turning half way. When the target is behind the source the edge runs
 * on past the source, goes vertically between the two rows and comes back, around the nodes
 *
 * @method edgePath
 * @param {Object} from x and y
 * @param {Object} to x and y
 * @return {String}
 * @public
 */
export function edgePath(from, to) {
    let start = `M ${from.x} ${from.y}`;
    if (to.x - from.x >= 2 * EDGE_STUB) {
        let midX = (from.x + to.x) / 2;
        return `${start} H ${midX} V ${to.y} H ${to.x}`;
    }
    let outX = from.x + EDGE_STUB;
    let inX = to.x - EDGE_STUB;
    let rowsOverlap = Math.abs(to.y - from.y) < nodeHeight(1);
    let midY = rowsOverlap ? Math.max(from.y, to.y) + nodeHeight(1) / 2 + EDGE_STUB : (from.y + to.y) / 2;
    return `${start} H ${outX} V ${midY} H ${inX} V ${to.y} H ${to.x}`;
}

/**
 * The box around nodes, or null when there are none
 *
 * @method bounds
 * @param {Array} nodes each with x, y and ports
 * @return {Object} minX, minY, maxX and maxY
 * @public
 */
export function bounds(nodes) {
    if (!nodes.length) {
        return null;
    }
    return nodes.reduce((box, node) => ({
        minX: Math.min(box.minX, node.x),
        minY: Math.min(box.minY, node.y),
        maxX: Math.max(box.maxX, node.x + NODE_WIDTH),
        maxY: Math.max(box.maxY, node.y + nodeHeight(node.ports.length))
    }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
}
