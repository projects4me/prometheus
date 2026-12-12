/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';
import { objectAt } from 'prometheus/utils/array/object-at';

/**
 * The draft of a direct thread with someone the user has no thread with yet. It loads the person; nothing is
 * saved until the first message is sent.
 *
 * @class New
 * @namespace Prometheus.Routes
 * @module App.Project.People
 * @extends App
 */
export default class AppProjectPeopleNewRoute extends App {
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
     * @property currentUser
     * @type Ember.Service
     * @private
     */
    @service currentUser;

    /**
     * Loads the person the draft is for
     *
     * @method model
     * @param {Object} params
     * @returns {Promise<Prometheus.Models.User|undefined>}
     */
    async model(params) {
        Logger.debug('AppProjectPeopleNewRoute::model');
        if (!/^[A-Za-z0-9-]+$/.test(params.user_id) || String(params.user_id) === String(this.currentUser.user.id)) {
            this.router.replaceWith('app.project.people.index');
            return undefined;
        }
        try {
            let users = await this.store.query('user', { query: `(User.id : ${params.user_id})`, limit: -1 });
            let user = objectAt(users, 0);
            if (!user) this.router.replaceWith('app.project.people.index');
            return user;
        } catch (error) {
            this.errorManager.handleError(error, { moduleName: 'user' });
        }
    }

    /**
     * Shows the person at the top of the list as the new thread
     *
     * @method setupController
     * @param {Controller} controller
     * @param {Prometheus.Models.User} model
     * @private
     */
    setupController(controller, model) {
        controller.model = model;
        controller.resetDraft();
        this.controllerFor('app.project.people').phonePane = 'thread';
        this.controllerFor('app.project.people').draftUser = model ?? null;
    }

    /**
     * Drops the draft from the list when the route is left
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     * @private
     */
    resetController(controller, isExiting) {
        if (isExiting) {
            this.controllerFor('app.project.people').draftUser = null;
        }
    }
}
