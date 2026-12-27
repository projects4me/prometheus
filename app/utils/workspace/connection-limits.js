/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The overridable limits of a connection, from the resource's `meta.effectiveLimits`. An entry is the value in
 * effect or `{ value, source, unit, default, maximum }`; `limits` holds the connection's own overrides.
 *
 * @method limitEntries
 * @param {Object} connection
 * @return {Object[]} `{ name, effective, source, unit, default, maximum, override }`, in the order Gaia sent them
 */
export function limitEntries(connection) {
    let effective = connection?.effectiveLimits ?? {};
    let own = connection?.limits ?? {};
    return Object.keys(effective).map((name) => {
        let entry = effective[name];
        let detail = entry !== null && typeof entry === 'object' ? entry : { value: entry };
        let override = own[name];
        return {
            name,
            effective: detail.value,
            source: detail.source,
            unit: detail.unit,
            default: detail.default,
            maximum: detail.maximum,
            override: override === undefined || override === null ? '' : String(override)
        };
    });
}

/**
 * The limits to PATCH: the filled drafts as whole numbers; an empty draft is left out, so the key inherits
 *
 * @method buildLimits
 * @param {Object} drafts name to typed value
 * @return {Object} `{ limits, errors }`, errors by name for values that are not whole numbers
 */
export function buildLimits(drafts) {
    let limits = {};
    let errors = {};
    Object.entries(drafts).forEach(([name, raw]) => {
        let value = String(raw ?? '').trim();
        if (value === '') {
            return;
        }
        if (/^\d+$/.test(value)) {
            limits[name] = Number(value);
        } else {
            errors[name] = true;
        }
    });
    return { limits, errors };
}

/**
 * Splits the messages of a refused save into the limits they name and the rest
 *
 * @method limitErrors
 * @param {Object} error the rejected save
 * @param {String[]} names the limit keys of the form
 * @return {Object} `{ fields: { <name>: message }, general: String[], forbidden: Boolean }`
 */
export function limitErrors(error, names) {
    let fields = {};
    let general = [];
    let entries = Array.isArray(error?.errors) ? error.errors : [];
    entries.forEach((entry) => {
        let detail = entry?.detail;
        if (!detail || detail === 'Adapter operation failed' || detail === entry?.title) {
            return;
        }
        let name = [...names].sort((a, b) => b.length - a.length).find((candidate) => detail.includes(candidate));
        if (name) {
            fields[name] ??= detail;
        } else {
            general.push(detail);
        }
    });
    let forbidden = error?.statusCode === 403 || entries.some((entry) => String(entry?.status) === '403');
    return { fields, general, forbidden };
}
