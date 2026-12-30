/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationSerializer from 'prometheus/serializers/application';

/**
 * The integrationfieldlist serializer. Gaia keeps `fields` (a list) in a text column, so it may arrive as JSON
 * text: it is read into a list, an unreadable one becomes an empty list.
 *
 * @class Integrationfieldlist
 * @namespace Prometheus.Serializers
 * @extends Application
 */
export default class IntegrationfieldlistSerializer extends ApplicationSerializer {
    /**
     * @method normalize
     * @param {DS.Model} modelClass
     * @param {Object} resourceHash
     * @return {Object}
     * @protected
     */
    normalize(modelClass, resourceHash) {
        if (resourceHash?.attributes && 'fields' in resourceHash.attributes) {
            let fields = resourceHash.attributes.fields;
            if (typeof fields === 'string') {
                try {
                    fields = JSON.parse(fields);
                } catch {
                    fields = [];
                }
            }
            resourceHash = { ...resourceHash, attributes: { ...resourceHash.attributes, fields: Array.isArray(fields) ? fields : [] } };
        }
        return super.normalize(modelClass, resourceHash);
    }
}
