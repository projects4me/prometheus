/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import EmberObject from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * Component Library demo of Issue::EditSheet: an Open button and the sheet over a stand-in issue, with the states
 * (all fields, dates only with an extra section, error) as controls. Saving and the comment go to the event log
 * through @onSave and @onComment, so the demo never reaches the API; Open issue and close are logged too.
 *
 * @class DeveloperDemosIssueEditSheet
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosIssueEditSheetComponent extends Component {
    states = ['all fields', 'dates only', 'error'];
    statuses = [{ id: 's1', name: 'new' }, { id: 's2', name: 'in_progress' }, { id: 's3', name: 'done' }];
    members = [{ id: '1', name: 'Ana Ahmed' }, { id: '2', name: 'Bilal Khan' }, { id: '3', name: 'Agent Odysseus', type: 'agent' }];
    milestones = [{ id: 'm1', name: 'Sprint 1' }, { id: 'm2', name: 'Sprint 2' }];

    @tracked state = 'all fields';
    @tracked isOpen = false;
    @tracked issue = this.makeIssue();

    /**
     * @method makeIssue
     * @return {EmberObject}
     * @private
     */
    makeIssue() {
        return EmberObject.create({
            id: 'demo-1', issueNumber: '4752', projectId: '1', subject: 'Fix the login page on Safari',
            status: 'in_progress', statusId: 's2', assignee: '1', milestoneId: 'm1', conversationRoomId: 'demo-room',
            startDate: '2026-11-23', endDate: '2026-11-27'
        });
    }

    /**
     * @property datesOnly
     * @type Boolean
     */
    get datesOnly() {
        return this.state === 'dates only';
    }

    /**
     * @method setState
     * @param {String} state
     */
    @action
    setState(state) {
        this.state = state;
        this.issue = this.makeIssue();
    }

    /**
     * @method open
     */
    @action
    open() {
        this.isOpen = true;
    }

    /**
     * Saves in the demo: logs the values; the error state fails like Gaia refusing, so the sheet shows the message
     * and puts the issue's values back.
     *
     * @method saveIssue
     * @param {Object} log The entry's event log
     * @param {Object} issue
     * @param {Object} values
     * @return {Promise}
     */
    @action
    async saveIssue(log, issue, values) {
        if (this.state === 'error') {
            log.log('save', 'refused');
            throw { errors: [{ detail: 'The milestone Sprint 2 is closed.' }] };
        }
        log.log('save', Object.entries(values).map(([name, value]) => `${name}: ${value}`).join(', '));
    }

    /**
     * @method comment
     * @param {Object} log The entry's event log
     * @param {Object} issue
     * @param {String} text
     */
    @action
    async comment(log, issue, text) {
        log.log('comment', text);
    }

    /**
     * @method saved
     * @param {Object} log The entry's event log
     * @param {Object} issue
     */
    @action
    saved(log, issue) {
        log.log('saved', `#${issue.issueNumber}`);
    }

    /**
     * @method openIssue
     * @param {Object} log The entry's event log
     * @param {Object} issue
     */
    @action
    openIssue(log, issue) {
        log.log('openIssue', `#${issue.issueNumber}`);
    }

    /**
     * @method closed
     * @param {Object} log The entry's event log
     */
    @action
    closed(log) {
        log.log('close');
        this.isOpen = false;
    }

    /**
     * @method reset
     */
    @action
    reset() {
        this.state = 'all fields';
        this.isOpen = false;
        this.issue = this.makeIssue();
    }
}
