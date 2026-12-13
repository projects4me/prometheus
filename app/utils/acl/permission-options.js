/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

const DEFAULT_OPTIONS = {
    apiOptions: { allow: '1', none: '0' },
    scopedApiOptions: { all: '1', members: '2', none: '0' }
};

/**
 * Picks the options key for a resource: scoped resources use `scopedApiOptions`.
 *
 * @method resolveOptionsKey
 * @param {string} resourceOrType resourceName (e.g. project.get) or an options key
 * @param {Object} aclSettings
 * @return {string}
 */
export function resolveOptionsKey(resourceOrType, aclSettings) {
    if (resourceOrType === 'apiOptions' || resourceOrType === 'scopedApiOptions') {
        return resourceOrType;
    }

    let scopedResources = aclSettings.scopedResources || [];
    if (typeof scopedResources === 'string') {
        try {
            scopedResources = JSON.parse(scopedResources);
        } catch {
            scopedResources = [];
        }
    }
    if (!Array.isArray(scopedResources)) {
        scopedResources = [];
    }

    return scopedResources.includes(resourceOrType) ? 'scopedApiOptions' : 'apiOptions';
}

/**
 * The option key to value map of a resource (`{all: '1', members: '2', none: '0'}`).
 *
 * @method permissionOptionValues
 * @param {string} resourceOrType
 * @param {Object} aclSettings
 * @return {Object}
 */
export function permissionOptionValues(resourceOrType, aclSettings) {
    let settings = aclSettings || {};
    let optionsKey = resolveOptionsKey(resourceOrType, settings);
    let apiOptions = settings[optionsKey] || {};

    return Object.assign(
        {},
        Object.keys(apiOptions).length > 0 ? apiOptions : DEFAULT_OPTIONS[optionsKey]
    );
}

/**
 * The widest option value of a resource: Allow / All (1) when offered, else the first non-None one.
 *
 * @method widestPermissionValue
 * @param {string} resourceOrType
 * @param {Object} aclSettings
 * @return {string|undefined}
 */
export function widestPermissionValue(resourceOrType, aclSettings) {
    let values = Object.values(permissionOptionValues(resourceOrType, aclSettings)).map(String);
    return values.includes('1') ? '1' : values.find((value) => value !== '0');
}
