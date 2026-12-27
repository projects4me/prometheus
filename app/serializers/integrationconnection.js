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

        return super.normalize(modelClass, resourceHash);
    }
}
