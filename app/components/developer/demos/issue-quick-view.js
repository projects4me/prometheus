/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import EmberObject from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const SUBJECTS = {
    short: 'Fix the login page on Safari',
    long: 'Reset password emails go out twice when the user clicks the link again before the first one arrives, averyveryverylongwordwithoutanyspacesthatmustwrapanywhere'
};

/**
 * A stand-in issue for the demo: saving resolves at once and never reaches the API
 *
 * @class DemoIssue
 * @private
 */
class DemoIssue extends EmberObject {
    async save() {
        return this;
    }
}

/**
 * Component Library demo of Issue::QuickView: one issue in a stand-in page, with the states, a long subject and
 * pinning as controls. Field changes, previous/next and close go to the event log.
 *
 * @class DeveloperDemosIssueQuickView
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosIssueQuickViewComponent extends Component {
    states = ['editable', 'read only', 'deleted', 'with back'];
    subjects = Object.keys(SUBJECTS);
    order = ['0', 'demo-1', 'demo-2'];

    @tracked state = 'editable';
    @tracked subjectKey = 'short';
    @tracked pinned = false;
    @tracked open = true;
    @tracked issue = this.makeIssue();

    /**
     * @method makeIssue
     * @return {DemoIssue}
     * @private
     */
    makeIssue() {
        return DemoIssue.create({
            id: 'demo-1', issueNumber: '4752', projectShortcode: 'demo', subject: SUBJECTS[this.subjectKey ?? 'short'],
            status: 'in_progress', priority: 'high', startDate: '2026-11-23', endDate: '2026-12-04',
            description: 'Steps to reproduce: open the login page in Safari 17, enter a valid user and press Enter twice. The second request fails with 401 and the page shows the error banner although the user is signed in.',
            deleted: this.state === 'deleted' ? '1' : '0'
        });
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
     * @method setSubject
     * @param {String} key
     */
    @action
    setSubject(key) {
        this.subjectKey = key;
        this.issue = this.makeIssue();
    }

    /**
     * @method togglePinned
     */
    @action
    togglePinned() {
        this.pinned = !this.pinned;
    }

    /**
     * @method setPinned
     * @param {Boolean} pinned
     */
    @action
    setPinned(pinned) {
        this.pinned = pinned;
    }

    /**
     * @method navigated
     * @param {Object} log The entry's event log
     * @param {String} id
     */
    @action
    navigated(log, id) {
        log.log('navigate', id);
    }

    /**
     * @method fieldChanged
     * @param {Object} log The entry's event log
     * @param {String} field
     * @param {String} value
     */
    @action
    fieldChanged(log, field, value) {
        log.log('fieldChange', `${field}: ${value}`);
    }

    /**
     * @method closed
     * @param {Object} log The entry's event log
     */
    @action
    closed(log) {
        log.log('close');
        this.open = false;
    }

    /**
     * @method wentBack
     * @param {Object} log The entry's event log
     */
    @action
    wentBack(log) {
        log.log('back');
    }

    /**
     * @method reopen
     */
    @action
    reopen() {
        this.open = true;
    }

    /**
     * @method reset
     */
    @action
    reset() {
        this.state = 'editable';
        this.subjectKey = 'short';
        this.pinned = false;
        this.open = true;
        this.issue = this.makeIssue();
    }
}
