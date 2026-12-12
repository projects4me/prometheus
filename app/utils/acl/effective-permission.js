/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * What a role permission without a stored row resolves to.
 *
 * Gaia returns the whole permission catalog for a role; a resource the role has no
 * row for comes back with `allowed: ''`. By RBAC decision D-011 such a resource follows
 * the live resolution mode: permissive allows it (field `write`), restrictive denies it
 * (field `none`). A stored value always wins.
 *
 * @module Utils.Acl.EffectivePermission
 * @namespace Prometheus.Utils
 */

/**
 * @constant RESOLUTION_PERMISSIVE
 * @type {string}
 */
export const RESOLUTION_PERMISSIVE = 'permissive';

/**
 * @constant RESOLUTION_RESTRICTIVE
 * @type {string}
 */
export const RESOLUTION_RESTRICTIVE = 'restrictive';

/**
 * The resolution mode from the ACL settings, `permissive` (Gaia's default) unless
 * the settings say `restrictive`.
 *
 * @method resolveResolutionMode
 * @param {Object|undefined} aclSettings the `aclSettings` system setting
 * @returns {string}
 */
export function resolveResolutionMode(aclSettings) {
    return aclSettings?.resolutionMode === RESOLUTION_RESTRICTIVE
        ? RESOLUTION_RESTRICTIVE
        : RESOLUTION_PERMISSIVE;
}

/**
 * Whether a permission has no stored row (`allowed` empty).
 *
 * @method isUnsetPermission
 * @param {*} allowed
 * @returns {boolean}
 */
export function isUnsetPermission(allowed) {
    return allowed === undefined || allowed === null || String(allowed) === '';
}

/**
 * Effective module-action value: the stored one, else `1` (allow / all) in
 * permissive mode and `0` (none) in restrictive mode.
 *
 * @method effectiveActionValue
 * @param {*} allowed the stored value
 * @param {string} resolutionMode
 * @returns {string}
 */
export function effectiveActionValue(allowed, resolutionMode) {
    if (!isUnsetPermission(allowed)) {
        return String(allowed);
    }
    return resolutionMode === RESOLUTION_RESTRICTIVE ? '0' : '1';
}

/**
 * Effective field access mode: the stored one, else `write` in permissive mode
 * and `none` in restrictive mode.
 *
 * @method effectiveFieldMode
 * @param {*} allowed the stored mode (`none`, `read` or `write`)
 * @param {string} resolutionMode
 * @returns {string}
 */
export function effectiveFieldMode(allowed, resolutionMode) {
    if (['none', 'read', 'write'].includes(allowed)) {
        return allowed;
    }
    return resolutionMode === RESOLUTION_RESTRICTIVE ? 'none' : 'write';
}
