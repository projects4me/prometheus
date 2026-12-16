/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationSerializer from 'prometheus/serializers/application';

/**
 * The setting serializer. Gaia describes a reliability limit in the resource
 * `meta.limit` (unit, default, maximum, overridableBy, effective); it is read
 * into the read-only `limit` attribute and never sent back.
 *
 * @class Setting
 * @namespace Prometheus.Serializers
 * @extends Application
 */
export default class SettingSerializer extends ApplicationSerializer {

    /**
     * Attribute serialization options
     *
     * @property attrs
     * @type Object
     * @protected
     */
    attrs = {
        limit: { serialize: false }
    };

    /**
     * Copies the resource meta limit into the attributes.
     *
     * @method normalize
     * @param {DS.Model} modelClass
     * @param {Object} resourceHash
     * @return {Object}
     * @protected
     */
    normalize(modelClass, resourceHash) {
        if (resourceHash?.meta?.limit) {
            resourceHash = {
                ...resourceHash,
                attributes: { ...resourceHash.attributes, limit: resourceHash.meta.limit }
            };
        }

        return super.normalize(modelClass, resourceHash);
    }
}
