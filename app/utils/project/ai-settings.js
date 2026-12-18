/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The four optional rate and budget limit fields of a `Projectai` record.
 *
 * @property LIMIT_FIELDS
 * @type Array<String>
 */
export const LIMIT_FIELDS = [
    'userRequestsPerHour',
    'projectRequestsPerHour',
    'userBudgetUsd',
    'projectBudgetUsd'
];

/**
 * The limit fields that require non-negative whole numbers.
 *
 * @property INTEGER_LIMIT_FIELDS
 * @type Set<String>
 */
export const INTEGER_LIMIT_FIELDS = new Set([
    'userRequestsPerHour',
    'projectRequestsPerHour'
]);

/**
 * Display order of form fields, used when focusing the first invalid control on submit.
 *
 * @property FIELD_ORDER
 * @type Array<String>
 */
export const FIELD_ORDER = [
    'agentId',
    ...LIMIT_FIELDS
];

const FIELD_PATTERNS = [
    ['userRequestsPerHour', /userRequestsPerHour|user[\s_-]*requests|user[\s_-]*rate/i],
    ['projectRequestsPerHour', /projectRequestsPerHour|project[\s_-]*requests|project[\s_-]*rate/i],
    ['userBudgetUsd', /userBudgetUsd|user[\s_-]*budget/i],
    ['projectBudgetUsd', /projectBudgetUsd|project[\s_-]*budget/i],
    ['agentId', /agentId|\bagent\b|delegab|delegation|workspace|not live|inactive/i]
];

/**
 * Formats a nullable numeric limit as a text field string (`null` / `undefined` -> `""`, `0` -> `"0"`).
 *
 * @method formatLimit
 * @param {Number|String|null|undefined} value
 * @return {String}
 */
export function formatLimit(value) {
    if (value === null || value === undefined || value === '') {
        return '';
    }
    return String(value);
}

/**
 * Builds the editable form draft from an existing `Projectai` record (or defaults when none exists yet).
 *
 * @method draftFromRecord
 * @param {Object|null|undefined} record
 * @return {Object}
 */
export function draftFromRecord(record) {
    return {
        enabled: Boolean(record?.enabled),
        agentId: record?.agentId ? String(record.agentId) : null,
        userRequestsPerHour: formatLimit(record?.userRequestsPerHour),
        projectRequestsPerHour: formatLimit(record?.projectRequestsPerHour),
        userBudgetUsd: formatLimit(record?.userBudgetUsd),
        projectBudgetUsd: formatLimit(record?.projectBudgetUsd)
    };
}

/**
 * Parses and validates one limit field draft string. Empty means no limit (`null`).
 *
 * @method parseLimit
 * @param {String} field
 * @param {String|Number|null|undefined} raw
 * @return {{valid: Boolean, value?: Number|null, reason?: String}}
 */
export function parseLimit(field, raw) {
    let trimmed = String(raw ?? '').trim();

    if (trimmed === '') {
        return { valid: true, value: null };
    }

    if (INTEGER_LIMIT_FIELDS.has(field)) {
        if (!/^\d+$/.test(trimmed)) {
            return { valid: false, reason: 'notWholeNumber' };
        }
        let parsed = Number.parseInt(trimmed, 10);
        if (!Number.isSafeInteger(parsed)) {
            return { valid: false, reason: 'notWholeNumber' };
        }
        return { valid: true, value: parsed };
    }

    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
        return { valid: false, reason: 'notNumber' };
    }
    let parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
        return { valid: false, reason: 'notNumber' };
    }
    return { valid: true, value: parsed };
}

/**
 * Validates one field of the draft and returns an error reason key or `null` when valid.
 *
 * @method validateField
 * @param {String} field
 * @param {Object} draft
 * @return {String|null}
 */
export function validateField(field, draft) {
    if (field === 'agentId') {
        return draft.enabled && !draft.agentId ? 'agentRequired' : null;
    }

    if (LIMIT_FIELDS.includes(field)) {
        let parsed = parseLimit(field, draft[field]);
        return parsed.valid ? null : parsed.reason;
    }

    return null;
}

/**
 * Validates the whole draft and returns parsed attribute values ready for Gaia.
 *
 * @method validateDraft
 * @param {Object} draft
 * @return {{valid: Boolean, errors: Object, values: Object}}
 */
export function validateDraft(draft) {
    let errors = {};
    let values = {
        enabled: Boolean(draft.enabled),
        agentId: draft.agentId ? String(draft.agentId) : null
    };

    let agentError = validateField('agentId', draft);
    if (agentError) {
        errors.agentId = agentError;
    }

    for (let field of LIMIT_FIELDS) {
        let parsed = parseLimit(field, draft[field]);
        if (!parsed.valid) {
            errors[field] = parsed.reason;
        } else {
            values[field] = parsed.value;
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        values
    };
}

/**
 * True when the draft differs from the saved `Projectai` record (or defaults when no record exists yet).
 *
 * @method isDraftDirty
 * @param {Object|null|undefined} record
 * @param {Object} draft
 * @return {Boolean}
 */
export function isDraftDirty(record, draft) {
    let baseline = draftFromRecord(record);

    if (Boolean(draft.enabled) !== baseline.enabled) {
        return true;
    }
    if ((draft.agentId || null) !== baseline.agentId) {
        return true;
    }

    return LIMIT_FIELDS.some((field) => String(draft[field] ?? '').trim() !== baseline[field]);
}

/**
 * Returns only the attributes whose parsed value differs from the current record, so PATCH sends
 * only changed fields (allowing AI to be turned off without re-sending an unchanged stale agentId).
 *
 * @method diffRecordChanges
 * @param {Object} record
 * @param {Object} values
 * @return {Object}
 */
export function diffRecordChanges(record, values) {
    let changes = {};

    if (Boolean(record.enabled) !== values.enabled) {
        changes.enabled = values.enabled;
    }

    let currentAgentId = record.agentId ? String(record.agentId) : null;
    if (currentAgentId !== values.agentId) {
        changes.agentId = values.agentId;
    }

    for (let field of LIMIT_FIELDS) {
        let current = record[field] === undefined || record[field] === '' ? null : record[field];
        if (current !== values[field]) {
            changes[field] = values[field];
        }
    }

    return changes;
}

/**
 * Extracts user-facing error messages from an Ember Data adapter error (422, 409, 403, etc.).
 *
 * @method extractErrorMessages
 * @param {Error} error
 * @param {String} fallbackMessage
 * @return {Array<String>}
 */
export function extractErrorMessages(error, fallbackMessage) {
    if (typeof error?.errors === 'string' && error.errors && error.errors !== 'Adapter operation failed') {
        return [error.errors];
    }

    let entries = Array.isArray(error?.errors) ? error.errors : [];
    let messages = entries
        .map((entry) => entry?.detail)
        .filter((detail) => typeof detail === 'string' && detail.trim() && detail !== 'Adapter operation failed');

    return messages.length ? messages : [fallbackMessage];
}

/**
 * Maps Gaia's refusal messages on a `Projectai` create/update to field-level errors and form-level messages.
 *
 * @method mapProjectaiRefusal
 * @param {Error} error
 * @param {String} fallbackMessage
 * @return {{fields: Object, general: Array<String>}}
 */
export function mapProjectaiRefusal(error, fallbackMessage) {
    let messages = extractErrorMessages(error, fallbackMessage);
    let fields = {};
    let general = [];

    for (let message of messages) {
        let match = FIELD_PATTERNS.find(([, pattern]) => pattern.test(message));
        if (match) {
            let field = match[0];
            fields[field] = fields[field] ? `${fields[field]} ${message}` : message;
        } else {
            general.push(message);
        }
    }

    return { fields, general };
}

/**
 * Formats workspace agents into `FormFields::FieldRelate` (`relate-user`) options. If the project's
 * saved `agentId` is no longer in the workspace's agent list (stale/deleted/moved), prepends a fallback
 * option so the picker preserves it and turning AI off works without changing the agent.
 *
 * @method buildAgentOptions
 * @param {Array<Object>} agents
 * @param {Object|null|undefined} savedAgent
 * @param {String|null|undefined} savedAgentId
 * @param {String} staleLabel
 * @return {Array<Object>}
 */
export function buildAgentOptions(agents, savedAgent, savedAgentId, staleLabel) {
    let options = (agents ?? []).map((agent) => ({
        value: String(agent.id),
        label: agent.name,
        isAgent: true,
        sponsorName: agent.sponsor?.name || ''
    }));

    if (savedAgentId && !options.some((opt) => opt.value === String(savedAgentId))) {
        options.unshift({
            value: String(savedAgentId),
            label: savedAgent?.name || staleLabel,
            isAgent: true,
            sponsorName: savedAgent?.sponsor?.name || '',
            isStale: true
        });
    }

    return options;
}
