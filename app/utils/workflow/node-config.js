/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The settings each node kind takes, so the properties panel can draw a form per kind. It mirrors the config fields
 * of Gaia's NodeKindCatalog and the operators of NodeConfigRules; Gaia still validates every config on save.
 *
 * A field has a name, a type and whether it is required, and may name its own translation key (`label`). The types are:
 * - `text` and `longText`: a string that may hold expressions such as `{issue.subject}`;
 * - `cron`: a cron expression;
 * - `duration`: an ISO-8601 duration such as PT15M or P2D, as Gaia stores it;
 * - `field`: a payload path of the trigger, such as `issue.priority`;
 * - `user`, `agent` and `issuetype`: the id of a record, or an expression that names one;
 * - `joinMode`: how many branches a join waits for, one of JOIN_MODES;
 * - `number`: a whole number, sent as a string;
 * - `formFields`: a list of { field, required }, the record fields a user task asks for;
 * - `escalation`: what a late user task does, one of ESCALATIONS;
 * - `users`: a list of user ids;
 * - `nameList`: a list of names, drawn as rows `{ name }` in the draft and saved as a list of strings;
 * - `outputMap`: name => expression, drawn as rows `{ name, value }` in the draft and saved as an object;
 * - `transformOutputs`: name => `{ expr: tree }`, drawn as rows `{ name, expr }` in the draft and saved as an object;
 * - `inputMap`: name => expression for the inputs the called workflow declares, kept as an object;
 * - `connectorInputs`: name => value for the inputs of a connector action's operation, each a fixed value or `{path}`;
 * - `workflow`: the id of the workflow a step runs;
 * - `connection`: the name of a connection of the workflow's workspace, as Gaia stores it;
 * - `operation`: an operation the connection's connector declares;
 * - `eventType`: an event type the connection's connector declares as a trigger;
 * - `loopMode`: how a loop runs its items, one of LOOP_MODES;
 * - `conditions`: a list of { field, operator, value };
 * - `cases`: a list of { key, conditions }, one output port per case.
 *
 * @class NodeConfig
 * @namespace Prometheus.Utils.Workflow
 */

import { supportsErrorPorts } from './node-catalog';
import { isExpression as isExpressionTree } from './value-map';

/**
 * The operators a filter or switch condition may use
 *
 * @property OPERATORS
 * @type Array
 * @public
 */
export const OPERATORS = ['equals', 'notEquals', 'contains', 'in', 'notIn', 'empty', 'notEmpty', 'gt', 'lt'];

/**
 * The operators that take no value
 *
 * @property VALUELESS_OPERATORS
 * @type Array
 * @public
 */
export const VALUELESS_OPERATORS = ['empty', 'notEmpty'];

/**
 * The port a switch takes when no case matches; a case can't use it as its key
 *
 * @property DEFAULT_PORT
 * @type String
 * @public
 */
export const DEFAULT_PORT = 'default';

/**
 * How many branches a join waits for: all, any or n of them
 *
 * @property JOIN_MODES
 * @type Array
 * @public
 */
export const JOIN_MODES = ['all', 'any', 'n'];

/**
 * The fewest branches a join with mode n can wait for
 *
 * @property MIN_JOIN_COUNT
 * @type Number
 * @public
 */
export const MIN_JOIN_COUNT = 2;

/**
 * Whether a value is a whole number of at least the minimum number of branches
 *
 * @method isBranchCount
 * @param {*} value
 * @return {Boolean}
 * @public
 */
export function isBranchCount(value) {
    let text = String(value ?? '').trim();
    return /^\d+$/.test(text) && Number(text) >= MIN_JOIN_COUNT;
}

/**
 * The retry settings a step can override, each a whole number sent as a string
 *
 * @property RETRY_KEYS
 * @type Array
 * @public
 */
export const RETRY_KEYS = ['maxAttempts', 'backoffBase', 'backoffMax'];

/**
 * Whether a value is a whole number of 1 or more
 *
 * @method isPositiveWhole
 * @param {*} value
 * @return {Boolean}
 * @public
 */
export function isPositiveWhole(value) {
    let text = String(value ?? '').trim();
    return /^\d+$/.test(text) && Number(text) >= 1;
}

/**
 * What a user task does when its deadline passes
 *
 * @property ESCALATIONS
 * @type Array
 * @public
 */
export const ESCALATIONS = ['reassign', 'notify', 'timeout'];

/**
 * How a loop over items runs them: one after the other, or several at once
 *
 * @property LOOP_MODES
 * @type Array
 * @public
 */
export const LOOP_MODES = ['sequential', 'parallel'];

/**
 * The names of a called workflow's inputs and outputs: letters, digits and underscores
 *
 * @property NAME_PATTERN
 * @type RegExp
 * @public
 */
export const NAME_PATTERN = /^\w+$/;

/**
 * The names of the values a transform step computes: letters, digits and underscores, not starting with a digit
 *
 * @property VARIABLE_PATTERN
 * @type RegExp
 * @public
 */
export const VARIABLE_PATTERN = /^[A-Za-z_]\w*$/;

const field = (name, type, required = false, label) => (label ? { name, type, required, label } : { name, type, required });

/**
 * The record fields whose value is one of a list, by the last segment of the field's path
 *
 * @property LOOKUP_FIELDS
 * @type Array
 * @public
 */
export const LOOKUP_FIELDS = ['priority', 'typeId', 'milestoneId', 'owner'];

/**
 * The lookup a set_field step's field takes its value from, or null for a field that takes free text
 *
 * @method lookupOf
 * @param {String} path the picked field
 * @return {String|null} `priority`, `typeId`, `milestoneId` or `owner`
 * @public
 */
export function lookupOf(path) {
    let name = String(path ?? '').split('.').pop();
    return LOOKUP_FIELDS.includes(name) ? name : null;
}

/**
 * The config fields of each kind, by category. Trigger events take none; the schedule takes its cron.
 *
 * @property FIELDS
 * @type Object
 * @private
 */
const FIELDS = {
    trigger: {
        schedule: [field('cron', 'cron', true)],
        called: [field('inputs', 'nameList', false, 'calledInputs'), field('outputs', 'outputMap', false, 'calledOutputs')],
        inbound_webhook: [field('connection', 'connection', true), field('eventType', 'eventType', true)]
    },
    condition: {
        filter: [field('conditions', 'conditions', true)],
        switch: [field('cases', 'cases', true)]
    },
    flow: {
        parallel_split: [],
        join: [field('mode', 'joinMode', true), field('count', 'number')],
        sub_process: [field('workflowId', 'workflow', true), field('inputs', 'inputMap', false, 'subProcessInputs')],
        loop_over: [
            field('items', 'text', true),
            field('workflowId', 'workflow', true),
            field('mode', 'loopMode', false, 'loopMode'),
            field('maxParallel', 'number', false)
        ]
    },
    actor: {
        run_agent: [
            field('agentId', 'agent', true),
            field('prompt', 'longText'),
            field('session', 'text'),
            field('model', 'text'),
            field('maxTurns', 'text'),
            field('claimTimeout', 'text'),
            field('timeout', 'text')
        ],
        ask_user: [field('userId', 'user', true), field('question', 'longText', true), field('deadline', 'duration')],
        user_task: [
            field('title', 'text', true, 'taskTitle'),
            field('assignee', 'user', true),
            field('formFields', 'formFields', true),
            field('deadline', 'duration', false, 'taskDeadline'),
            field('escalation', 'escalation'),
            field('escalateTo', 'user'),
            field('notifyUsers', 'users')
        ]
    },
    timer: {
        delay: [field('duration', 'duration', true)],
        wait_until: [field('until', 'text', true)]
    },
    action: {
        assign: [field('assigneeId', 'user', true)],
        set_field: [field('field', 'field', true), field('value', 'text', true)],
        set_status: [field('status', 'statusName', true)],
        add_comment: [field('body', 'longText', true), field('ownerId', 'user')],
        create_issue: [
            field('subject', 'text', true),
            field('description', 'longText'),
            field('projectId', 'project'),
            field('typeId', 'issuetype'),
            field('priority', 'issuepriority'),
            field('status', 'issuestatus', false, 'issueStatus'),
            field('ownerId', 'user'),
            field('assigneeId', 'user')
        ],
        create_wiki: [field('title', 'text', true), field('body', 'longText'), field('ownerId', 'user')],
        notify: [field('userId', 'user', true), field('message', 'longText', true)],
        call_tool: [field('toolId', 'text', true)],
        connector_action: [
            field('connection', 'connection', true),
            field('operation', 'operation', true),
            field('inputs', 'connectorInputs', false, 'operationInputs')
        ],
        transform: [field('outputs', 'transformOutputs', true, 'transformOutputs')]
    }
};

/**
 * An ISO-8601 duration with at least one part, such as PT15M, P2D or P1DT12H
 *
 * @property DURATION_PATTERN
 * @type RegExp
 * @public
 */
export const DURATION_PATTERN = /^P(?=\d|T\d)(\d+W)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?$/;

/**
 * Whether a value is a duration Gaia can read; Gaia still enforces the maximum
 *
 * @method isDuration
 * @param {String} value
 * @return {Boolean}
 * @public
 */
export function isDuration(value) {
    return DURATION_PATTERN.test(String(value ?? '').trim());
}

/**
 * The config fields of a kind, empty for a kind that takes none
 *
 * @method configFields
 * @param {String} category
 * @param {String} kind
 * @return {Array}
 * @public
 */
export function configFields(category, kind) {
    return FIELDS[category]?.[kind] ?? [];
}

/**
 * Whether a value is one expression over the run's values, such as `{issue.assignee}`
 *
 * @method isExpression
 * @param {*} value
 * @return {Boolean}
 * @public
 */
export function isExpression(value) {
    return typeof value === 'string' && /^\{[^{}]+\}$/.test(value.trim());
}

/**
 * The expression that names a payload path
 *
 * @method expressionOf
 * @param {String} path
 * @return {String}
 * @public
 */
export function expressionOf(path) {
    return `{${path}}`;
}

/**
 * Payload path segments that hold the id of a user, such as issue.assignee or actor.id
 *
 * @property ACTOR_SEGMENT
 * @type RegExp
 * @private
 */
const ACTOR_SEGMENT = /^(id|assignee|owner|.+Id|.+User)$/;

/**
 * The payload paths that may hold the id of a user or an agent
 *
 * @method actorPaths
 * @param {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @return {Array} the matching paths
 * @public
 */
export function actorPaths(payloadFields = []) {
    return payloadFields
        .map(({ path }) => String(path))
        .filter(path => path.split('.').some(segment => ACTOR_SEGMENT.test(segment)));
}

/**
 * The picker choice of a payload field: its path, led by its title when the connector gave it one
 *
 * @method fieldChoice
 * @param {Object} field `{ path, title? }`
 * @return {Object} `{ label, value }`
 * @public
 */
export function fieldChoice({ path, title }) {
    return { label: title ? `${title} (${path})` : path, value: path };
}

/**
 * Whether a config value counts as set: Gaia treats null and '' as missing
 *
 * @method isSet
 * @param {*} value
 * @return {Boolean}
 * @private
 */
function isSet(value) {
    return value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '');
}

/**
 * A condition as Gaia takes it: the value is left out for operators that take none
 *
 * @method cleanCondition
 * @param {Object} condition
 * @return {Object}
 * @private
 */
function cleanCondition(condition = {}) {
    let clean = { field: condition.field ?? '', operator: condition.operator ?? '' };
    if (!VALUELESS_OPERATORS.includes(clean.operator) && isSet(condition.value)) {
        clean.value = condition.value;
    }
    return clean;
}

/**
 * The draft with the escalation a deadline implies: a deadline without a choice times out
 *
 * @method withEscalation
 * @param {Object} draft
 * @return {Object}
 * @public
 */
export function withEscalation(draft = {}) {
    return isSet(draft.deadline) && !isSet(draft.escalation) ? { ...draft, escalation: 'timeout' } : draft;
}

/**
 * Whether a user task keeps a setting: the escalation settings need a deadline, and the targets only
 * belong to their escalation
 *
 * @method userTaskKeeps
 * @param {String} name
 * @param {Object} draft
 * @return {Boolean}
 * @public
 */
export function userTaskKeeps(name, draft = {}) {
    draft = withEscalation(draft);
    let late = isSet(draft.deadline);
    if (name === 'escalation') {
        return late;
    }
    if (name === 'escalateTo') {
        return late && draft.escalation === 'reassign';
    }
    return name !== 'notifyUsers' || (late && draft.escalation === 'notify');
}

/**
 * The rows of a list setting in the draft: names with their expression, or names alone
 *
 * @method toDraft
 * @param {String} category
 * @param {String} kind
 * @param {Object} config the step's saved config
 * @return {Object} a copy of the config with the name lists and output maps as rows
 * @public
 */
export function toDraft(category, kind, config = {}) {
    let draft = JSON.parse(JSON.stringify(config ?? {}));
    configFields(category, kind).forEach(({ name, type }) => {
        if (type === 'nameList') {
            draft[name] = (Array.isArray(draft[name]) ? draft[name] : []).map(entry => ({ name: String(entry) }));
        } else if (type === 'transformOutputs') {
            let map = draft[name] && typeof draft[name] === 'object' && !Array.isArray(draft[name]) ? draft[name] : {};
            draft[name] = Object.entries(map).map(([key, value]) => ({ name: key, expr: value?.expr ?? null }));
        } else if (type === 'outputMap') {
            let map = draft[name] && typeof draft[name] === 'object' && !Array.isArray(draft[name]) ? draft[name] : {};
            draft[name] = Object.entries(map).map(([key, value]) => ({ name: key, value: String(value ?? '') }));
        }
    });
    return draft;
}

/**
 * Whether the name rows hold a name that isn't letters, digits and underscores, or one twice
 *
 * @method invalidNames
 * @param {Array} rows [{ name }]
 * @param {RegExp} pattern the form a name must have
 * @return {Boolean}
 * @public
 */
export function invalidNames(rows, pattern = NAME_PATTERN) {
    let names = (Array.isArray(rows) ? rows : []).map(row => String(row?.name ?? '').trim()).filter(name => name !== '');
    return names.some(name => !pattern.test(name)) || new Set(names).size !== names.length;
}

/**
 * The config a form's draft saves as: only the kind's fields, without the unset ones, and with the conditions
 * of filters and switch cases cleaned. Gaia refuses settings a kind doesn't take, so other keys are dropped.
 *
 * @method buildConfig
 * @param {String} category
 * @param {String} kind
 * @param {Object} draft
 * @return {Object}
 * @public
 */
export function buildConfig(category, kind, draft = {}) {
    let config = {};
    if (category === 'actor' && kind === 'user_task') {
        draft = withEscalation(draft);
    }
    configFields(category, kind).forEach(({ name, type }) => {
        let value = draft?.[name];
        if (type === 'joinMode' && !isSet(value)) {
            value = 'all';
        }
        if (type === 'nameList') {
            value = Array.isArray(value) ? value.map(row => String(row?.name ?? '').trim()).filter(isSet) : value;
        } else if (type === 'transformOutputs') {
            value = Array.isArray(value)
                ? Object.fromEntries(value.map(row => [String(row?.name ?? '').trim(), { expr: row?.expr ?? null }]).filter(([key]) => key !== ''))
                : value;
        } else if (type === 'outputMap') {
            value = Array.isArray(value)
                ? Object.fromEntries(value.map(row => [String(row?.name ?? '').trim(), String(row?.value ?? '').trim()]).filter(([key]) => key !== ''))
                : value;
        } else if (type === 'inputMap' || type === 'connectorInputs') {
            value = value && typeof value === 'object'
                ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, isExpressionTree(entry) ? entry : String(entry ?? '').trim()]).filter(([, entry]) => entry !== ''))
                : value;
        } else if (type === 'formFields') {
            value = Array.isArray(value)
                ? value.filter(row => isSet(row?.field)).map(row => ({ field: row.field, required: Boolean(row.required) }))
                : value;
        } else if (type === 'users') {
            value = Array.isArray(value) ? value.filter(isSet).map(String) : value;
        } else if (type === 'conditions') {
            value = Array.isArray(value) ? value.map(cleanCondition) : value;
        } else if (type === 'cases') {
            value = Array.isArray(value)
                ? value.map(entry => ({
                    key: (entry?.key ?? '').trim(),
                    conditions: (entry?.conditions ?? []).map(cleanCondition)
                }))
                : value;
        } else if (typeof value === 'string') {
            value = value.trim();
        } else if (type === 'number' && isSet(value)) {
            value = String(value).trim();
        }
        if (category === 'actor' && kind === 'user_task' && !userTaskKeeps(name, draft)) {
            return;
        }
        if (name === 'count' && category === 'flow' && kind === 'join' && draft?.mode !== 'n') {
            return;
        }
        if (name === 'maxParallel' && category === 'flow' && kind === 'loop_over' && draft?.mode !== 'parallel') {
            return;
        }
        let isMap = value && typeof value === 'object' && !Array.isArray(value);
        if (isMap ? Object.keys(value).length > 0 : Array.isArray(value) ? value.length > 0 : isSet(value)) {
            config[name] = value;
        }
    });
    if (supportsErrorPorts(category, kind)) {
        let retry = {};
        RETRY_KEYS.forEach(key => {
            let value = draft?.retry?.[key];
            if (isSet(value)) {
                retry[key] = String(value).trim();
            }
        });
        if (Object.keys(retry).length) {
            config.retry = retry;
        }
    }
    return config;
}

/**
 * The payload paths the triggers of a graph offer, with their types, in catalog order and without repeats.
 * The pickers of every other step offer these.
 *
 * @method triggerFields
 * @param {Array} nodes the graph's nodes
 * @param {Array} events the trigger catalog, as Workflowevent records or plain objects
 * @return {Array} [{ path, type }]
 * @public
 */
export function triggerFields(nodes = [], events = []) {
    let kinds = nodes.filter(node => node.category === 'trigger').map(node => node.kind);
    let seen = new Set();
    let fields = [];
    events.filter(event => kinds.includes(event.name ?? event.id)).forEach(event => {
        (event.fields ?? []).forEach(entry => {
            if (entry?.path && !seen.has(entry.path)) {
                seen.add(entry.path);
                fields.push({ path: entry.path, type: entry.type });
            }
        });
    });
    return fields;
}

/**
 * The record fields a user task can ask for: the trigger's payload paths of the form `model.field`, offered
 * by the bare field name Gaia takes. Gaia still refuses secure and protected fields.
 *
 * @method recordFieldOptions
 * @param {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @return {Array} [{ label, value }], one per field name
 * @public
 */
export function recordFieldOptions(payloadFields = []) {
    let seen = new Set();
    let options = [];
    payloadFields.forEach(({ path }) => {
        let parts = String(path).split('.');
        if (parts[0] !== 'vars' && parts.length === 2 && !seen.has(parts[1])) {
            seen.add(parts[1]);
            options.push({ label: parts[1], value: parts[1] });
        }
    });
    return options;
}

/**
 * The names of the values the transform steps of a graph compute, in graph order and without repeats
 *
 * @method variableNames
 * @param {Array} nodes the graph's nodes
 * @return {Array}
 * @public
 */
export function variableNames(nodes = []) {
    let names = nodes
        .filter(node => node.category === 'action' && node.kind === 'transform')
        .flatMap(node => Object.keys(node.config?.outputs ?? {}));
    return [...new Set(names)];
}

/**
 * The payload paths a later step may read: the trigger's, then `vars.<name>` for each computed value
 *
 * @method withVariables
 * @param {Array} payloadFields the trigger's payload paths, as [{ path, type }]
 * @param {Array} names the computed values' names
 * @return {Array}
 * @public
 */
export function withVariables(payloadFields = [], names = []) {
    return [...payloadFields, ...names.map(name => ({ path: `vars.${name}`, type: 'any' }))];
}
