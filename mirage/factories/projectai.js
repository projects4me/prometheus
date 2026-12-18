import { Factory } from 'miragejs';
import * as date from '../helpers/getDate';

export default Factory.extend({
	projectId: null,
	enabled: false,
	provider: null,
	agentId: null,
	userRequestsPerHour: null,
	projectRequestsPerHour: null,
	userBudgetUsd: null,
	projectBudgetUsd: null,
	deleted: false,
	dateCreated() {
		return date.createdDate(1, 5);
	},
	dateModified() {
		return date.modifiedDate(1, 4);
	}
});
