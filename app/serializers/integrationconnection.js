/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationSerializer from 'prometheus/serializers/application';

/**
 * The integrationconnection serializer. Gaia describes the limits a connection may override in the resource
 * `meta.effectiveLimits` (key to the value in effect, or `{ value, source, unit, default, maximum }`); it is read
 * into the read-only `effectiveLimits` attribute and never sent back.
 *
 * @class Integrationconnection
 * @namespace Prometheus.Serializers
 * @extends Application
 */
export default class IntegrationconnectionSerializer extends ApplicationSerializer {
    attrs = {
        effectiveLimits: { serialize: false }
    };

    /**
     * Copies the resource meta effective limits into the attributes.
     *
     * @method normalize
     * @param {DS.Model} modelClass
     * @param {Object} resourceHash
     * @return {Object}
     * @protected
     */
    normalize(modelClass, resourceHash) {
        if (resourceHash?.meta?.effectiveLimits) {
            resourceHash = {
                ...resourceHash,
                attributes: { ...resourceHash.attributes, effectiveLimits: resourceHash.meta.effectiveLimits }
            };
        }

        if (resourceHash?.attributes) {
            let attributes = { ...resourceHash.attributes };
            if ('config' in attributes) {
                attributes.config = this.parseObject(attributes.config, {});
            }
            if ('limits' in attributes) {
                attributes.limits = this.parseObject(attributes.limits, null);
            }
            resourceHash = { ...resourceHash, attributes };
        }

        return super.normalize(modelClass, resourceHash);
    }

    /**
     * Gaia sends `config` and `limits` as JSON text. Only the top level is parsed, so a value such as "123" stays text.
     *
     * @method parseObject
     * @param {String|Object|null} value
     * @param {Object|null} fallback What empty or invalid text becomes
     * @return {Object|null}
     * @private
     */
    parseObject(value, fallback) {
        let parsed = value;
        if (typeof value === 'string') {
            try {
                parsed = JSON.parse(value);
            } catch {
                return fallback;
            }
        }
        return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
    }
}
