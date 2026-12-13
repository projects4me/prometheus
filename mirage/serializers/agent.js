import ApplicationSerializer from './application';

/**
 * Gaia returns `userId`, `sponsorId` and `workspaceId` of an agent as attributes next to its `user`, `sponsor` and `workspace` relationships.
 * Mirage turns the foreign keys of the relationships into relationship data only, so they are added back.
 */
export default ApplicationSerializer.extend({
	getResourceObjectForModel(model) {
		let resource = ApplicationSerializer.prototype.getResourceObjectForModel.apply(this, arguments);

		resource.attributes = { ...resource.attributes, userId: model.userId, sponsorId: model.sponsorId, workspaceId: model.workspaceId };

		return resource;
	}
});
