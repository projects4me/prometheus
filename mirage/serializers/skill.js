import ApplicationSerializer from './application';

/**
 * Gaia returns `workspaceId` as an attribute next to the `workspace` relationship.
 * Mirage turns the foreign key into relationship data only, so it is added back.
 */
export default ApplicationSerializer.extend({
	getResourceObjectForModel(model) {
		let resource = ApplicationSerializer.prototype.getResourceObjectForModel.apply(this, arguments);

		resource.attributes = { ...resource.attributes, workspaceId: model.workspaceId };

		return resource;
	}
});
