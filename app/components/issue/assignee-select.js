import { action } from '@ember/object';
import AppComponent from 'prometheus/components/app';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * Shows an issue's assignee and lets the user pick another project member.
 * Used by the issue details and by the task board's issue cards.
 *
 * @class IssueAssigneeSelectComponent
 * @namespace Prometheus.Components
 * @extends Prometheus.Components.App
 */
export default class IssueAssigneeSelectComponent extends AppComponent {
    /**
     * Active project members other than the current assignee.
     *
     * @property availableAssignees
     * @type {Array}
     * @public
     */
    get availableAssignees() {
        if (!this.args.members) {
            return [];
        }

        return toArray(this.args.members).filter(member =>
            member.get('id') !== this.args.issue.assignedTo?.get('id') &&
            member.get('accountStatus') === 'active'
        );
    }

    /**
     * Closes the menu, then updates the assignee.
     *
     * @method pick
     * @param {Prometheus.Models.User} member The chosen assignee
     * @param {Function} close Closes the dropdown menu
     * @public
     */
    @action pick(member, close) {
        close();
        this.updateAssignee(member);
    }

    /**
     * Updates the assignee of the issue.
     *
     * @method updateAssignee
     * @param {Prometheus.Models.User} newAssignee The new assignee to set
     * @public
     */
    @action updateAssignee(newAssignee) {
        const issue = this.args.issue;
        const toast = this.toasts.show({
            text: this.intl.t('views.app.issue.detail.assigneeUpdating', { name: newAssignee.name }),
            kind: 'info',
            duration: 0
        });

        issue.assignedTo = newAssignee;
        issue.assignee = newAssignee.id;

        issue.save().then(() => {
            toast.update({
                text: this.intl.t('views.app.issue.detail.assigneeUpdated', { name: newAssignee.name }),
                kind: 'success',
                duration: 3000
            });
            this.notifyUpdated(issue);
        }).catch(() => {
            toast.update({
                text: this.intl.t('views.app.issue.detail.assigneeUpdateFailed', { name: newAssignee.name }),
                kind: 'error',
                duration: 3000
            });
            issue.rollbackAttributes();
            this.notifyUpdated(issue);
        });
    }

    /**
     * Calls the optional @onUpdated callback.
     *
     * @method notifyUpdated
     * @param {Prometheus.Models.Issue} issue
     * @public
     */
    notifyUpdated(issue) {
        if (this.args.onUpdated) {
            this.args.onUpdated(issue);
        }
    }
}
