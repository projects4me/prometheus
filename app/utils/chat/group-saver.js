/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { createChatComment } from 'prometheus/utils/chat/chat-comment';

/**
 * Saves a new group thread in steps: the group chat room, one converser per member, then the first message.
 * A step that failed is kept, so `run` can be called again (Retry) and only does what is left: the saved group
 * and the members already added are not saved twice.
 *
 * @class GroupSaver
 * @namespace Prometheus.Utils.Chat
 */
export default class GroupSaver {
    /**
     * @param {Object} options
     * @param {Object} options.store The Ember Data store
     * @param {String} options.projectId
     * @param {String} options.name The group name
     * @param {String[]} options.memberIds The ids of the members to add (Gaia adds the current user)
     * @param {String} options.message The first message, may be empty
     */
    constructor({ store, projectId, name, memberIds, message }) {
        this.store = store;
        this.projectId = projectId;
        this.name = name;
        this.added = new Set();
        this.pending = [...memberIds];
        this.message = message?.trim() ? message : '';
        this.room = null;
        this.messageSaved = false;
    }

    /**
     * Takes the members and the message as they are now (the user may change them before a Retry): members already
     * added are not added again, and a first message already saved is kept.
     *
     * @method update
     * @param {String[]} memberIds
     * @param {String} message
     */
    update(memberIds, message) {
        this.pending = memberIds.filter((id) => !this.added.has(id));
        if (!this.messageSaved) {
            this.message = message?.trim() ? message : '';
        }
    }

    /**
     * Saves what is not saved yet. Stops at the first failed step and throws its error.
     *
     * @method run
     * @returns {Promise<Prometheus.Models.Chatroom>} the group, once everything is saved
     */
    async run() {
        if (!this.room) {
            this.room = await this.createRoom();
        }
        while (this.pending.length) {
            await this.addMember(this.pending[0]);
            this.added.add(this.pending.shift());
        }
        if (this.message && !this.messageSaved) {
            await createChatComment(this.store, this.room.id, this.message, []);
            this.messageSaved = true;
        }
        return this.room;
    }

    /**
     * @method createRoom
     * @returns {Promise<Prometheus.Models.Chatroom>}
     * @private
     */
    async createRoom() {
        let room = this.store.createRecord('chatroom', { projectId: this.projectId, roomType: 'group', subject: this.name });
        try {
            return await room.save();
        } catch (error) {
            if (room.isNew) {
                room.unloadRecord();
            }
            throw error;
        }
    }

    /**
     * @method addMember
     * @param {String} userId
     * @returns {Promise}
     * @private
     */
    async addMember(userId) {
        let converser = this.store.createRecord('converser', { chatRoomId: this.room.id, userId });
        try {
            await converser.save();
        } catch (error) {
            if (converser.isNew) {
                converser.unloadRecord();
            }
            throw error;
        }
    }
}
