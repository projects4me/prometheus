/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ProjectRelated from 'prometheus/controllers/prometheus/projectrelated';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import ThreadTags from 'prometheus/utils/state/thread-tags';
import ThreadComments from 'prometheus/utils/state/thread-comments';
import { createChatComment } from 'prometheus/utils/chat/chat-comment';

/**
 * The controller of one open people thread: it owns the messages of the chat room (their own paged query) and
 * saves the messages the user sends
 *
 * @class Thread
 * @namespace Prometheus.Controllers
 * @module App.Project.People
 * @extends ProjectRelated
 */
export default class AppProjectPeopleThreadController extends ProjectRelated {
    /**
     * @property store
     * @type Ember.Service
     * @private
     */
    @service store;

    /**
     * @property tags
     * @type Ember.Service
     * @private
     */
    @service tags;

    /**
     * The open chat room
     *
     * @property model
     * @type Prometheus.Models.Chatroom
     * @public
     */
    @tracked model = null;

    /**
     * The messages of the open chat room
     *
     * @property threadComments
     * @type ThreadComments
     * @public
     */
    threadComments = new ThreadComments({ store: this.store, pageSize: 10, owner: this, relatedTo: 'chatrooms' });

    /**
     * The tags of the open chat room, for the Details pane
     *
     * @property threadTags
     * @type ThreadTags
     * @public
     */
    threadTags = new ThreadTags({ tags: this.tags, owner: this, relatedTo: 'chatroom' });

    /**
     * Loads the newest messages of the room
     *
     * @method openThread
     * @param {Prometheus.Models.Chatroom} room
     * @param {String} projectId
     * @returns {Promise}
     * @public
     */
    openThread(room, projectId) {
        this.threadTags.open(room?.id ?? null, projectId ?? null);
        return this.threadComments.open(room?.id ?? null);
    }

    /**
     * @method reloadTags
     * @returns {Promise}
     * @public
     */
    @action reloadTags() {
        return this.threadTags.reload();
    }

    /**
     * @method loadOlder
     * @returns {Promise}
     * @public
     */
    @action loadOlder() {
        return this.threadComments.loadOlder();
    }

    /**
     * Saves a message and shows it as the newest one
     *
     * @method send
     * @param {String} roomId
     * @param {String} contents
     * @param {Array} mentionedIssues
     * @returns {Promise<Object>}
     * @public
     */
    @action async send(roomId, contents, mentionedIssues) {
        let comment = await createChatComment(this.store, roomId, contents, mentionedIssues);
        if (!this.isDestroying && !this.isDestroyed && this.threadComments.roomId === roomId) {
            this.threadComments.add(comment);
        }
        return comment;
    }
}
