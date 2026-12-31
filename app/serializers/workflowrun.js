/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ApplicationSerializer from 'prometheus/serializers/application';

/**
 * The workflowrun serializer. Gaia stores the trigger data of a run (`inputs`) as JSON text; the top level is
 * parsed so the run page can show it as a tree. Text that is not an object or array stays as it arrived.
 *
 * @class Workflowrun
 * @namespace Prometheus.Serializers
 * @extends Application
 */
export default class WorkflowrunSerializer extends ApplicationSerializer {
    /**
     * @method normalize
     * @param {DS.Model} modelClass
     * @param {Object} resourceHash
     * @return {Object}
     * @protected
     */
    normalize(modelClass, resourceHash) {
        if (typeof resourceHash?.attributes?.inputs === 'string') {
            resourceHash = {
                ...resourceHash,
                attributes: { ...resourceHash.attributes, inputs: this.parseInputs(resourceHash.attributes.inputs) }
            };
        }
        return super.normalize(modelClass, resourceHash);
    }

    /**
     * @method parseInputs
     * @param {String} text
     * @return {Object|Array|String} the parsed object or array, else the text
     * @private
     */
    parseInputs(text) {
        try {
            let parsed = JSON.parse(text);
            return parsed !== null && typeof parsed === 'object' ? parsed : text;
        } catch {
            return text;
        }
    }
}
