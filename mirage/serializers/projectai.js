import ApplicationSerializer from './application';

/**
 * Gaia returns `projectId` and `agentId` of a Projectai record as attributes next to its
 * `project` and `agent` relationships. Mirage turns relationship foreign keys into
 * relationship data only, so they are added back here.
 */
export default ApplicationSerializer.extend({
	getResourceObjectForModel(model) {
		let resource = ApplicationSerializer.prototype.getResourceObjectForModel.apply(this, arguments);

		resource.attributes = {
			...resource.attributes,
			projectId: model.projectId ?? null,
			agentId: model.agentId ?? null
		};

		return resource;
	}
});
