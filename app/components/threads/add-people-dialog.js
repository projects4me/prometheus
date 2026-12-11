/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { addMembers } from 'prometheus/utils/chat/group-actions';

/**
 * The Add people dialog of a group thread: the project members who are not in the group yet, people only.
 * The caller passes `@room`, `@members` (the project members) and `@onClose`.
 *
 * @class ThreadsAddPeopleDialogComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsAddPeopleDialogComponent extends Component {
    @service store;
    @service agentDirectory;
    @service intl;

    @tracked selected = [];
    @tracked error = '';

    /**
     * The people who can be added, as `{ label, value }`
     *
     * @property options
     * @type Object[]
     */
    get options() {
        let inGroup = new Set((this.args.room?.hasMany('conversers').value() ?? []).map((user) => String(user.id)));
        return Array.from(this.args.members ?? [])
            .filter((user) => !inGroup.has(String(user.id)) && !this.agentDirectory.isAgent(user.id, user.type))
            .map((user) => ({ label: user.name, value: user.id }));
    }

    @action
    select(options) {
        this.selected = options || [];
    }

    /**
     * Adds the chosen people; a failure keeps the dialog open with the error and adds no one
     *
     * @method save
     * @returns {Promise<Boolean>} whether they were added, which closes the dialog
     */
    @action
    async save() {
        let ids = new Set(this.selected.map((option) => String(option.value)));
        let users = Array.from(this.args.members ?? []).filter((user) => ids.has(String(user.id)));
        this.error = '';
        try {
            await addMembers(this.store, this.args.room, users);
        } catch {
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.error = this.intl.t('views.app.conversation.people.addPeopleDialog.failed');
            }
            return false;
        }
        return true;
    }
}
