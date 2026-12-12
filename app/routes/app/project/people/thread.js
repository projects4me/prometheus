/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';
import { objectAt } from 'prometheus/utils/array/object-at';

/**
 * One direct or group thread of the people view: it loads the chat room with the other person or the members
 * (the messages come through their own query in the thread controller)
 *
 * @class Thread
 * @namespace Prometheus.Routes
 * @module App.Project.People
 * @extends App
 */
export default class AppProjectPeopleThreadRoute extends App {
    /**
     * @property trackedProject
     * @type Ember.Service
     * @public
     */
    @service trackedProject;

    /**
     * @property router
     * @type Ember.Service
     * @private
     */
    @service router;

    /**
     * Loads the chat room of the selected project; Gaia returns it only to its members
     *
     * @method model
     * @param {Object} params
     * @returns {Promise<Prometheus.Models.Chatroom|undefined>}
     */
    async model(params) {
        Logger.debug('AppProjectPeopleThreadRoute::model');
        let projectId = this.trackedProject.getProjectId();
        if (!/^[A-Za-z0-9-]+$/.test(params.conversation_id)) {
            this.router.replaceWith('app.project.people.index');
            return undefined;
        }
        try {
            let rooms = await this.store.query('chatroom', {
                query: `((Chatroom.id : ${params.conversation_id}) AND (Chatroom.projectId : ${projectId}))`,
                rels: 'directUser,conversers,issue',
                limit: -1
            });
            let room = objectAt(rooms, 0);
            // an unknown or inaccessible room goes back to the list
            if (!room) this.router.replaceWith('app.project.people.index');
            return room;
        } catch (error) {
            this.errorManager.handleError(error, { moduleName: 'chatroom' });
        }
    }

    /**
     * @method setupController
     * @param {Controller} controller
     * @param {Prometheus.Models.Chatroom} model
     * @private
     */
    setupController(controller, model) {
        controller.model = model;
        let layout = this.controllerFor('app.project.people');
        layout.draftUser = null;
        layout.phonePane = 'thread';
        layout.threadController = controller;
        controller.openThread(model, this.trackedProject.getProjectId());
    }

    /**
     * Takes the thread out of the Details pane when the thread is left
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     * @private
     */
    resetController(controller, isExiting) {
        if (isExiting) {
            this.controllerFor('app.project.people').threadController = null;
            controller.stopLive();
        }
    }
}
