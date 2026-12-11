/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { saveRoom } from 'prometheus/utils/chat/group-actions';

/**
 * The Link issue dialog of a thread: picks an issue of the project and saves it as the thread's issue.
 * The caller passes `@room`, `@projectId` and `@onClose`.
 *
 * @class ThreadsLinkIssueDialogComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsLinkIssueDialogComponent extends Component {
    @service store;
    @service intl;

    @tracked selected = null;
    @tracked error = '';

    /**
     * Issues of the project that match the text (number or subject)
     *
     * @method search
     * @param {String} text
     * @returns {Promise<Object[]>} options `{ id, name, number, status }`
     */
    @action
    async search(text) {
        // keep only plain search characters so the text can't change the query structure
        let term = String(text ?? '').replace(/[^\p{L}\p{N} _.#-]/gu, '').trim();
        let clause = term ? ` AND ((Issue.issueNumber CONTAINS ${term}) OR (Issue.subject CONTAINS ${term}))` : '';
        let issues;
        try {
            issues = await this.store.query('issue', {
                query: `((Issue.projectId : ${this.args.projectId})${clause})`,
                limit: 10,
                rels: 'none',
                sort: 'Issue.issueNumber',
                order: 'DESC'
            });
        } catch {
            return [];
        }
        return issues.slice().map((issue) => ({ id: issue.id, name: issue.subject, number: issue.issueNumber, status: issue.status }));
    }

    @action
    select(option) {
        this.selected = option || null;
    }

    /**
     * Links the chosen issue; a failure keeps the dialog open with the error and the thread is unchanged
     *
     * @method save
     * @returns {Promise<Boolean>} whether it was linked, which closes the dialog
     */
    @action
    async save() {
        this.error = '';
        try {
            await saveRoom(this.args.room, { issueId: this.selected.id, issue: this.store.peekRecord('issue', this.selected.id) });
        } catch {
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.error = this.intl.t('views.app.conversation.people.linkIssueDialog.failed');
            }
            return false;
        }
        return true;
    }
}
