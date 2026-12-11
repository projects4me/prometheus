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
 * The Rename dialog of a group thread: the group name. The caller passes `@room` and `@onClose`.
 *
 * @class ThreadsRenameDialogComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class ThreadsRenameDialogComponent extends Component {
    @service intl;

    @tracked name = this.args.room?.subject ?? '';
    @tracked error = '';

    get isValid() {
        return this.name.trim() !== '';
    }

    /**
     * Saves the new name; a failure keeps the dialog open with the error and the old name stays
     *
     * @method save
     * @returns {Promise<Boolean>} whether the name was saved, which closes the dialog
     */
    @action
    async save() {
        this.error = '';
        try {
            await saveRoom(this.args.room, { subject: this.name.trim() });
        } catch {
            if (!isDestroying(this) && !isDestroyed(this)) {
                this.error = this.intl.t('views.app.conversation.people.renameDialog.failed');
            }
            return false;
        }
        return true;
    }
}
