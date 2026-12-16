import ApplicationSerializer from './application';

/**
 * Mirrors Gaia: a reliability limit's description (`limit`) is sent in the
 * resource `meta`, not in its attributes.
 */
export default ApplicationSerializer.extend({
    getResourceObjectForModel() {
        let resource = ApplicationSerializer.prototype.getResourceObjectForModel.apply(this, arguments);
        let limit = resource.attributes.limit;

        delete resource.attributes.limit;
        if (limit) {
            resource.meta = { limit };
        }

        return resource;
    }
});
