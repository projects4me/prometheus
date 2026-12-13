/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ProjectRelated from 'prometheus/controllers/prometheus/projectrelated';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { inject as controller } from '@ember/controller';
import { service } from '@ember/service';
import directKey from 'prometheus/utils/chat/direct-key';
import { createChatComment, isConflict } from 'prometheus/utils/chat/chat-comment';

/**
 * The controller of the draft of a direct thread: nothing is saved until the first message is sent. Then it
 * creates the direct chat room, saves the message and opens the thread. If the room already exists (Gaia answers
 * 409) the message goes to that room.
 *
 * @class New
 * @namespace Prometheus.Controllers
 * @module App.Project.People
 * @extends ProjectRelated
 */
export default class AppProjectPeopleNewController extends ProjectRelated {
    /**
     * @property store
     * @type Ember.Service
     * @private
     */
    @service store;

    /**
     * @property router
     * @type Ember.Service
     * @private
     */
    @service router;

    /**
     * @property trackedProject
     * @type Ember.Service
     * @private
     */
    @service trackedProject;

    /**
     * @property currentUser
     * @type Ember.Service
     * @private
     */
    @service currentUser;

    /**
     * @property peopleController
     * @type Prometheus.Controllers.App.Project.People
     * @private
     */
    @controller('app.project.people') peopleController;

    /**
     * The person the draft is for
     *
     * @property model
     * @type Prometheus.Models.User
     * @public
     */
    @tracked model = null;

    /**
     * The room created by a first send whose message failed, so the retry posts there instead of creating again
     *
     * @property createdRoom
     * @type Prometheus.Models.Chatroom
     * @private
     */
    createdRoom = null;

    /**
     * Forgets a room of an earlier draft
     *
     * @method resetDraft
     * @public
     */
    resetDraft() {
        this.createdRoom = null;
    }

    /**
     * Sends the first message: creates the direct room, saves the message there and opens the thread
     *
     * @method send
     * @param {Prometheus.Models.User} user
     * @param {String} contents
     * @param {Array} mentionedIssues
     * @returns {Promise}
     * @public
     */
    @action async send(user, contents, mentionedIssues) {
        let room = this.createdRoom ?? await this.openRoom(user);
        this.createdRoom = room;
        await createChatComment(this.store, room.id, contents, mentionedIssues);
        if (this.isDestroying || this.isDestroyed) return;
        this.peopleController.roomStarted(room);
        await this.router.transitionTo('app.project.people.thread', room.id);
    }

    /**
     * Creates the direct room with the person, or finds the one that exists already
     *
     * @method openRoom
     * @param {Prometheus.Models.User} user
     * @returns {Promise<Prometheus.Models.Chatroom>}
     * @private
     */
    async openRoom(user) {
        let projectId = this.trackedProject.getProjectId();
        let room = this.store.createRecord('chatroom', { projectId, roomType: 'direct', directUserId: user.id });
        try {
            return await room.save();
        } catch (error) {
            if (room.isNew) {
                room.unloadRecord();
            }
            if (!isConflict(error)) throw error;
            let key = directKey(this.currentUser.user.id, user.id);
            let rooms = await this.store.query('chatroom', {
                query: `((Chatroom.projectId : ${projectId}) AND (Chatroom.roomType : direct) AND (Chatroom.directKey : ${key}))`,
                limit: -1
            });
            let existing = rooms.slice()[0];
            if (!existing) throw error;
            return existing;
        }
    }
}
