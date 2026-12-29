/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationSerializer from 'prometheus/serializers/application';

/**
 * The integrationoptionlist serializer. Gaia keeps `options` (a list) and `context` (an object) in text columns, so
 * either may arrive as JSON text: both are read into their real shape, a list that can't be read as an empty one.
 *
 * @class Integrationoptionlist
 * @namespace Prometheus.Serializers
 * @extends Application
 */
export default class IntegrationoptionlistSerializer extends ApplicationSerializer {
    /**
     * @method normalize
     * @param {DS.Model} modelClass
     * @param {Object} resourceHash
     * @return {Object}
     * @protected
     */
    normalize(modelClass, resourceHash) {
        if (resourceHash?.attributes) {
            let attributes = { ...resourceHash.attributes };
            if ('options' in attributes) {
                attributes.options = this.parse(attributes.options, Array.isArray, []);
            }
            if ('context' in attributes) {
                attributes.context = this.parse(attributes.context, value => value !== null && typeof value === 'object' && !Array.isArray(value), {});
            }
            resourceHash = { ...resourceHash, attributes };
        }
        return super.normalize(modelClass, resourceHash);
    }

    /**
     * @method parse
     * @param {String|Object|Array|null} value
     * @param {Function} isShape whether the parsed value has the wanted shape
     * @param {Object|Array} fallback what empty or invalid text becomes
     * @return {Object|Array}
     * @private
     */
    parse(value, isShape, fallback) {
        let parsed = value;
        if (typeof value === 'string') {
            try {
                parsed = JSON.parse(value);
            } catch {
                return fallback;
            }
        }
        return isShape(parsed) ? parsed : fallback;
    }
}
