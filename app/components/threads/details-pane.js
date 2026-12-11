/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { leaveGroup, saveRoom } from 'prometheus/utils/chat/group-actions';

/**
 * The Details pane of a people thread. The caller passes `@room`, `@members` (the project members), `@tags` (the
 * ThreadTags state), `@onTagsSaved` and `@onLeft(room)`.
 *
 * @class ThreadsDetailsPaneComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsDetailsPaneComponent extends Component {
    @service store;
    @service currentUser;
    @service confirmPrompt;
    @service intl;

    @tracked showAdd = false;
    @tracked showLink = false;
    @tracked leaveError = '';
    @tracked leaving = false;
    @tracked issueError = '';

    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }

    @action
    openAdd() {
        this.showAdd = true;
    }

    @action
    closeAdd() {
        this.showAdd = false;
    }

    @action
    openLink() {
        this.issueError = '';
        this.showLink = true;
    }

    @action
    closeLink() {
        this.showLink = false;
    }

    /**
     * Clears the linked issue; a failure puts it back and shows the error in the Linked issue box
     *
     * @method clearIssue
     * @returns {Promise}
     */
    @action
    async clearIssue() {
        this.issueError = '';
        try {
            await saveRoom(this.args.room, { issueId: null, issue: null });
        } catch {
            if (!this.gone) {
                this.issueError = this.intl.t('views.app.conversation.people.linkIssueDialog.failed');
            }
        }
    }

    /**
     * Leaves the group after a confirmation: removes your converser row, then the caller goes back to the list.
     * A failure shows the error next to the button.
     *
     * @method leave
     * @returns {Promise}
     */
    @action
    async leave() {
        if (this.leaving) return;
        this.leaveError = '';
        let confirmed = await this.confirmPrompt.ask({
            message: 'views.app.conversation.people.leaveConfirm',
            messageParams: { name: this.args.room.subject || this.intl.t('views.app.conversation.people.groupName') },
            confirmLabel: 'views.app.conversation.people.leave',
            closeLabel: 'global.form.cancel'
        });
        if (!confirmed || this.gone) return;
        this.leaving = true;
        try {
            await leaveGroup(this.store, this.args.room, this.currentUser.user?.id);
        } catch {
            if (!this.gone) {
                this.leaveError = this.intl.t('views.app.conversation.people.leaveFailed');
            }
            return;
        } finally {
            if (!this.gone) this.leaving = false;
        }
        if (!this.gone) {
            await this.args.onLeft?.(this.args.room);
        }
    }
}
