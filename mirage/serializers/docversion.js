import ApplicationSerializer from './application';

/**
 * Gaia never returns the html in a list of doc versions, only a get by id does.
 */
export default ApplicationSerializer.extend({
	serialize() {
		let json = ApplicationSerializer.prototype.serialize.apply(this, arguments);

		if (Array.isArray(json.data)) {
			json.data.forEach((resource) => resource.attributes && delete resource.attributes.html);
		}

		return json;
	}
});
