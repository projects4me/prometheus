/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppComponent from '../app';
import { action } from '@ember/object';
import { registerDestructor, isDestroying, isDestroyed } from '@ember/destroyable';
import { service } from '@ember/service';
import format from 'prometheus/utils/data/format';

/**
 * The Add Issue dialog of the task board, shared: subject, description, type, status, priority and dates in an
 * AppUi::Modal. It creates the issue record with the current user as owner, reporter and assignee, applies the
 * presets from @defaults (a null preset clears the field, e.g. the assignee), saves through @save and then calls
 * @onCreated and @onClose. A draft that was not saved is unloaded when the modal goes away.
 *
 * @class IssueQuickCreateModalComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Issue::QuickCreateModal @defaults={{hash statusId=status.id status=status.name milestoneId=milestone.id}} @statuses={{@statuses}} @issueTypes={{@issueTypes}} @save={{@save}} @onCreated={{this.created}} @onClose={{this.close}} />
 */
export default class IssueQuickCreateModalComponent extends AppComponent {
	@service store;

	/**
	 * The new issue record the form edits
	 *
	 * @property newIssue
	 * @type Object
	 * @protected
	 */
	newIssue = null;

	constructor() {
		super(...arguments);
		this.newIssue = this.store.createRecord('issue', {
			owner: this.currentUser.user.id,
			assignee: this.currentUser.user.id,
			reportedUser: this.currentUser.user.id,
			projectId: this.trackedProject.getProjectId(),
			projectShortcode: this.trackedProject.shortCode,
			assignedTo: this.currentUser.user
		});
		Object.entries(this.args.defaults ?? {}).forEach(([key, value]) => {
			if (value !== undefined) this.newIssue[key] = value;
		});
		registerDestructor(this, () => {
			if (this.newIssue?.isNew) this.newIssue.unloadRecord();
		});
	}

	/**
	 * The list of issue statuses
	 *
	 * @property issueStatusList
	 * @type Array
	 */
	get issueStatusList() {
		return new format(this).getIssueStatusList(this.args.statuses);
	}

	/**
	 * The list of issue types
	 *
	 * @property typeList
	 * @type Array
	 */
	get typeList() {
		return new format(this).getIssueTypeList(this.args.issueTypes);
	}

	/**
	 * The list of priorities
	 *
	 * @property priority
	 * @type Array
	 */
	get priority() {
		return new format(this).getList('views.app.issue.lists.priority');
	}

	/**
	 * Saves the new issue behind a progress toast, then hands it to @onCreated and closes
	 *
	 * @method saveIssue
	 * @public
	 */
	@action async saveIssue() {
		let toast = this.toasts.show({
			text: this.intl.t('views.app.board.issue.creating'),
			kind: 'info',
			duration: 0
		});
		try {
			await this.args.save('issueCreate', 'issue', this.newIssue, false);
			if (isDestroying(this) || isDestroyed(this)) return;

			this.newIssue.issuetype = this.store.peekRecord('issuetype', this.newIssue.typeId);

			toast.update({
				text: this.intl.t('views.app.board.issue.created', {
					subject: this.newIssue.subject
				}),
				kind: 'success',
				duration: 3000
			});
			this.args.onCreated?.(this.newIssue);
			this.args.onClose?.();
		} catch (error) {
			toast.update({
				text: this.intl.t('views.app.board.issue.error'),
				kind: 'error',
				duration: 3000
			});
			Logger.error('IssueQuickCreateModalComponent::saveIssue - Error:', error);
		}
	}
}
