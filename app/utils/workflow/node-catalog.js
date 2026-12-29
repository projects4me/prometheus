/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The node kinds a workflow can use, by category, with the output ports each kind offers. It mirrors Gaia's
 * NodeKindCatalog and TriggerEventCatalog so the editor can offer the kinds and draw their ports; Gaia still
 * validates every node and edge on save.
 *
 * @class NodeCatalog
 * @namespace Prometheus.Utils.Workflow
 */

/**
 * The drag type a palette item carries to the canvas
 *
 * @property NODE_DRAG_TYPE
 * @type String
 * @public
 */
export const NODE_DRAG_TYPE = 'application/x-p4m-workflow-node';

/**
 * The categories in palette order
 *
 * @property CATEGORIES
 * @type Array
 * @public
 */
export const CATEGORIES = ['trigger', 'condition', 'flow', 'actor', 'timer', 'action'];

/**
 * The Font Awesome icon of each category
 *
 * @property CATEGORY_ICONS
 * @type Object
 * @public
 */
export const CATEGORY_ICONS = {
    trigger: 'bolt',
    condition: 'code-fork',
    flow: 'sitemap',
    actor: 'user',
    timer: 'clock-o',
    action: 'cog'
};

const NEXT = ['next'];

/**
 * The one output port of a parallel split; every edge that leaves it starts a branch
 *
 * @property SPLIT_PORT
 * @type String
 * @public
 */
export const SPLIT_PORT = 'out';

/**
 * The fixed output ports of each kind, by category. A switch adds one port per case of its config.
 *
 * @property KINDS
 * @type Object
 * @private
 */
const KINDS = {
    trigger: {
        'issue.created': NEXT,
        'issue.modified': NEXT,
        'issue.assignee.changed': NEXT,
        'issue.status.changed': NEXT,
        'comment.added': NEXT,
        'wiki.created': NEXT,
        'wiki.modified': NEXT,
        'time.logged': NEXT,
        'milestone.completed': NEXT,
        'schedule': NEXT,
        'called': NEXT,
        'inbound_webhook': NEXT
    },
    condition: {
        filter: ['pass', 'fail'],
        switch: ['default']
    },
    flow: {
        parallel_split: [SPLIT_PORT],
        join: ['done'],
        sub_process: ['done', 'failed'],
        loop_over: ['done', 'failed']
    },
    actor: {
        run_agent: ['done', 'needs_input', 'blocked', 'failed', 'limit'],
        ask_user: ['replied', 'reassigned'],
        user_task: ['done']
    },
    timer: {
        delay: ['done'],
        wait_until: ['done']
    },
    action: {
        assign: NEXT,
        set_field: NEXT,
        set_status: NEXT,
        add_comment: NEXT,
        create_issue: NEXT,
        create_wiki: NEXT,
        notify: NEXT,
        call_tool: NEXT,
        connector_action: ['done'],
        transform: NEXT,
        end: []
    }
};

/**
 * The kinds only an integration flow can use, by category; the palette offers them in the Integrations group
 * instead of their own category's, and not at all in a business workflow
 *
 * @property INTEGRATION_KINDS
 * @type Object
 * @public
 */
export const INTEGRATION_KINDS = {
    trigger: ['inbound_webhook'],
    action: ['connector_action']
};

/**
 * The kind of workflow that may use the integration kinds
 *
 * @property INTEGRATION_FLOW
 * @type String
 * @public
 */
export const INTEGRATION_FLOW = 'integration_flow';

/**
 * Whether the kind is one only an integration flow can use
 *
 * @method isIntegrationKind
 * @param {String} category
 * @param {String} kind
 * @return {Boolean}
 * @public
 */
export function isIntegrationKind(category, kind) {
    return (INTEGRATION_KINDS[category] ?? []).includes(kind);
}

/**
 * The kinds of a category, in catalog order
 *
 * @method kindsOf
 * @param {String} category
 * @return {Array}
 * @public
 */
export function kindsOf(category) {
    return Object.keys(KINDS[category] ?? {});
}

/**
 * Whether the kind belongs to the category
 *
 * @method hasKind
 * @param {String} category
 * @param {String} kind
 * @return {Boolean}
 * @public
 */
export function hasKind(category, kind) {
    return Boolean(KINDS[category]?.[kind]);
}

/**
 * The output ports of a node of this kind with this config: the switch cases first, then the fixed ports, then
 * the business outcomes of a connector action's operation
 *
 * @method portsOf
 * @param {String} category
 * @param {String} kind
 * @param {Object} config
 * @param {Array} outcomes the business outcomes of the operation a connector action calls
 * @return {Array}
 * @public
 */
export function portsOf(category, kind, config = {}, outcomes = []) {
    let cases = Array.isArray(config?.cases) ? config.cases : [];
    let caseKeys = cases.map(entry => entry?.key).filter(key => typeof key === 'string' && key !== '');
    let ports = [...caseKeys, ...(KINDS[category]?.[kind] ?? []), ...(hasOutcomePorts(category, kind) ? outcomes : [])];
    let conditional = CONDITIONAL_PORTS[`${category}.${kind}`];
    if (conditional && isSetting(config?.[conditional.setting]) && matchesRequired(conditional.requires, config)) {
        ports.push(conditional.port);
    }
    return [...new Set(ports)];
}

/**
 * Whether the kind has a port per business outcome of the operation it calls (the connector action)
 *
 * @method hasOutcomePorts
 * @param {String} category
 * @param {String} kind
 * @return {Boolean}
 * @public
 */
export function hasOutcomePorts(category, kind) {
    return category === 'action' && kind === 'connector_action';
}

/**
 * Ports a kind only has while one of its settings is set, with the setting that turns them on
 *
 * @property CONDITIONAL_PORTS
 * @type Object
 * @public
 */
const CONDITIONAL_PORTS = {
    'actor.ask_user': { port: 'timeout', setting: 'deadline' },
    'actor.user_task': { port: 'timeout', setting: 'deadline', requires: { escalation: 'timeout' } }
};

/**
 * Whether the config holds every value a conditional port also requires, such as escalation `timeout`;
 * an unset value counts as the required one, because a deadline without a choice means `timeout`
 *
 * @method matchesRequired
 * @param {Object} requires setting name => required value, if any
 * @param {Object} config
 * @return {Boolean}
 * @private
 */
function matchesRequired(requires, config) {
    return Object.entries(requires ?? {}).every(([name, value]) => (config?.[name] ?? value) === value);
}

/**
 * The error ports a step can catch its own failure on, in the order the node draws them
 *
 * @property ERROR_PORTS
 * @type Array
 * @public
 */
export const ERROR_PORTS = ['error', 'error:retryable', 'error:non_retryable', 'error:needs_attention', 'error:timeout'];

/**
 * The port an action's undo path leaves from
 *
 * @property COMPENSATE_PORT
 * @type String
 * @public
 */
export const COMPENSATE_PORT = 'compensate';

/**
 * Whether the port catches a failure
 *
 * @method isErrorPort
 * @param {String} port
 * @return {Boolean}
 * @public
 */
export function isErrorPort(port) {
    return ERROR_PORTS.includes(port);
}

/**
 * Whether the port is one the editor adds on request (an error port or the compensate port) rather than one
 * the kind and its config give
 *
 * @method isOptionalPort
 * @param {String} port
 * @return {Boolean}
 * @public
 */
export function isOptionalPort(port) {
    return isErrorPort(port) || port === COMPENSATE_PORT;
}

/**
 * Whether the step can catch its failure on an error port and override its retries: actors and actions that
 * do work (not triggers, conditions, flow or timer steps, and not End)
 *
 * @method supportsErrorPorts
 * @param {String} category
 * @param {String} kind
 * @return {Boolean}
 * @public
 */
export function supportsErrorPorts(category, kind) {
    return (category === 'actor' || category === 'action') && kind !== 'end';
}

/**
 * Whether the step can be undone: action steps that do work
 *
 * @method supportsCompensation
 * @param {String} category
 * @param {String} kind
 * @return {Boolean}
 * @public
 */
export function supportsCompensation(category, kind) {
    return category === 'action' && kind !== 'end';
}

/**
 * Puts optional ports in drawing order: the error ports in catalog order, then compensate; repeats and ports
 * that are neither are dropped
 *
 * @method sortOptionalPorts
 * @param {Array} ports
 * @return {Array}
 * @public
 */
export function sortOptionalPorts(ports = []) {
    return [...ERROR_PORTS, COMPENSATE_PORT].filter(port => ports.includes(port));
}

/**
 * The translation key of an optional port's label
 *
 * @method portLabelKey
 * @param {String} port
 * @return {String} the key, or undefined for a port that shows its name
 * @public
 */
export function portLabelKey(port) {
    return isOptionalPort(port) ? `views.app.workflow.ports.${port.replace(':', '_')}` : undefined;
}

function isSetting(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
}

/**
 * The port of the kind that exists only while its setting is set, if it has one
 *
 * @method conditionalPort
 * @param {String} category
 * @param {String} kind
 * @return {Object} { port, setting } or undefined
 * @public
 */
export function conditionalPort(category, kind) {
    return CONDITIONAL_PORTS[`${category}.${kind}`];
}

/**
 * Whether several edges may leave the port: only the port of a parallel split fans out
 *
 * @method allowsFanOut
 * @param {String} category
 * @param {String} kind
 * @param {String} port
 * @return {Boolean}
 * @public
 */
export function allowsFanOut(category, kind, port) {
    return category === 'flow' && kind === 'parallel_split' && port === SPLIT_PORT;
}

/**
 * Whether nodes of the category take incoming edges; triggers start a workflow, so they don't
 *
 * @method hasInput
 * @param {String} category
 * @return {Boolean}
 * @public
 */
export function hasInput(category) {
    return category !== 'trigger';
}

/**
 * The translation key of a kind's label; kinds such as issue.created contain dots, which the key can't
 *
 * @method kindLabelKey
 * @param {String} kind
 * @return {String}
 * @public
 */
export function kindLabelKey(kind) {
    return `views.app.workflow.kinds.${String(kind).replace(/\./g, '_')}`;
}
