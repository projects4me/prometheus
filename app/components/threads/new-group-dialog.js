/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import GroupSaver from 'prometheus/utils/chat/group-saver';

export const MIN_MEMBERS = 2;

/**
 * The New group dialog of the people threads: the group name, the members (at least two) and an optional first
 * message. The caller passes `@members` (the project members), `@onClose` and `@onCreated(room)`.
 *
 * @class ThreadsNewGroupDialogComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsNewGroupDialogComponent extends Component {
    @service store;
    @service trackedProject;
    @service currentUser;
    @service agentDirectory;
    @service intl;

    @tracked name = '';
    @tracked selected = [];
    @tracked message = '';

    /**
     * The error of a failed save; the dialog then offers Retry
     *
     * @property error
     * @type String
     */
    @tracked error = '';

    @tracked saver = null;

    /**
     * Whether the component is torn down
     *
     * @property gone
     * @type Boolean
     */
    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }

    /**
     * The people who can be added, as `{ label, value }`: the project members other than you, without agents
     *
     * @property options
     * @type Object[]
     */
    get options() {
        let me = String(this.currentUser.user?.id);
        return Array.from(this.args.members ?? [])
            .filter((user) => String(user.id) !== me && !this.agentDirectory.isAgent(user.id, user.type))
            .map((user) => ({ label: user.name, value: user.id }));
    }

    /**
     * Whether the group can be created: it has a name and at least two members
     *
     * @property isValid
     * @type Boolean
     */
    get isValid() {
        return this.name.trim() !== '' && this.selected.length >= MIN_MEMBERS;
    }

    /**
     * @property confirmLabel
     * @type String
     */
    get confirmLabel() {
        return this.saver ? 'views.app.conversation.people.newGroupDialog.retry' : 'views.app.conversation.people.newGroupDialog.confirm';
    }

    /**
     * @method selectMembers
     * @param {Object[]} options
     */
    @action
    selectMembers(options) {
        this.selected = options || [];
    }

    /**
     * @method setMessage
     * @param {String} value
     */
    @action
    setMessage(value) {
        this.message = value ?? '';
    }

    /**
     * Saves the group, its members and the first message, then opens the group. A failure keeps the dialog open
     * with the error; the retry saves only what is left.
     *
     * @method create
     * @returns {Promise<Boolean>} whether everything was saved, which closes the dialog
     */
    @action
    async create() {
        let memberIds = this.selected.map((option) => option.value).filter((id) => this.options.some((o) => o.value === id));
        if (this.saver) {
            this.saver.update(memberIds, this.message);
        } else {
            this.saver = new GroupSaver({
                store: this.store,
                projectId: this.trackedProject.getProjectId(),
                name: this.name.trim(),
                memberIds,
                message: this.message
            });
        }
        this.error = '';
        let room;
        try {
            room = await this.saver.run();
        } catch {
            if (!this.gone) {
                this.error = this.intl.t('views.app.conversation.people.newGroupDialog.failed');
            }
            return false;
        }
        // The group is saved; a failed transition must not report a failed save
        if (!this.gone) {
            try {
                await this.args.onCreated?.(room);
            } catch {
                // the dialog closes either way
            }
        }
        return true;
    }
}
