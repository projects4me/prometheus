/*
* Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
*/

/**
* The validation metadata of the quick create issue form (`Issue::QuickCreateModal`): the `issueCreate` section
* a controller puts in its `metadata`, so its `validateField` and `save` can validate the dialog's fields. Shared
* by every page that opens the dialog (the task board, the calendar).
*
* @method issueCreateSection
* @param {Object} intl the intl service, for the validation messages
* @returns {Object} the metadata section
*/
export function issueCreateSection(intl) {
	return {
		name: "issueCreate",
		fields: [
			{
				name: "subject",
				validations: {
					default: {
						type: "string",
						rules: [
							{
								name: "required"
							}
						]
					}
				}
			},
			{
				name: "typeId",
				validations: {
					default: {
						type: "string",
						rules: [
							{
								name: "required"
							}
						]
					}
				}
			},
			{
				name: "statusId",
				validations: {
					default: {
						type: "string",
						rules: [
							{
								name: "required"
							}
						]
					}
				}
			},
			{
				name: "priority",
				validations: {
					default: {
						type: "string",
						rules: [
							{
								name: "required"
							}
						]
					}
				}
			},
			{
				name: "startDate",
				validations: {
					default: {
						type: "string",
						rules: [
							{
								name: "required"
							}
						]
					}
				}
			},
			{
				name: "endDate",
				validations: {
					default: {
						type: "string",
						rules: [
							{
								name: "required"
							},
							{
								name: "test",
								value: [
									'end-date-greater-than-start-date',
									intl.t(
										'views.app.issue.create.validations.endDateGreaterThanStartDate'
									),
									function(value) {
										const endDate = new Date(value);
										const startDate = new Date(this.parent.startDate);
										return endDate >= startDate;
									}
								]
							}
						]
					}
				}
			}
		]
	};
}
