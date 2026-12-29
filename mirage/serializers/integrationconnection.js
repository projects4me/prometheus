import ApplicationSerializer from './application';

/**
 * Gaia stores `config` and `limits` in text columns and sends them as JSON text, so Mirage does the same.
 * The records keep the objects (tests read them), only the response is text.
 */
export default ApplicationSerializer.extend({
	getResourceObjectForModel() {
		let resource = ApplicationSerializer.prototype.getResourceObjectForModel.apply(this, arguments);

		for (let name of ['config', 'limits']) {
			if (resource.attributes[name] !== undefined && resource.attributes[name] !== null) {
				resource.attributes[name] = JSON.stringify(resource.attributes[name]);
			}
		}

		return resource;
	}
});
