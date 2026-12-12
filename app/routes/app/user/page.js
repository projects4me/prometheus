/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from "prometheus/routes/app";
import { getOwner } from '@ember/owner';
import { hashSettled } from 'rsvp';
import extractHashSettled from 'prometheus/utils/rsvp/extract-hash-settled';

import { objectAt } from 'prometheus/utils/array/object-at';
import { toArray } from 'prometheus/utils/array/to-array';
import { pushRecords } from 'prometheus/utils/array/record-list';
/**
 * The user page
 *
 * @class Page
 * @namespace Prometheus.Routes
 * @module App.User
 * @extends App
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class PageRoute extends App {
    /**
     * Loads the browser when it was not loaded yet (after a visit to the create or management page)
     *
     * @method beforeModel
     * @returns {Promise}
     * @protected
     */
    async beforeModel(transition) {
        await super.beforeModel(transition);
        return getOwner(this).lookup('route:app.user').ensureBrowser();
    }

    /**
     * Clears the open user in the browser when the page is left
     *
     * @method resetController
     * @param {Controller} controller
     * @param {Boolean} isExiting
     * @protected
     */
    resetController(controller, isExiting) {
        if (isExiting) {
            this.controllerFor('app.user').selectedUserId = null;
        }
    }

    model(params) {
        Logger.debug('+Prometheus.Routes.App.User::model()');
        let _self = this;
        const userId = params.user_id;

        let _userOptions = {
            query: `(User.id : ${userId})`,
            rels: 'badgeLevels,badges,timeSpent,projects,openClosedProject,openClosedIssue,collaboration,latestProjects,latestIssues,mostWorkedMembers,recentActivities',
            limit: -1
        };

        let _skillOptions = {
            query: `(Userskill.userId : ${userId})`,
            limit: -1
        };

        let _identityOptions = {
            query: `(Useridentity.userId : ${userId})`,
            limit: -1
        };

        let _qualificationOptions = {
            query: `(Userqualification.userId : ${userId})`,
            sort: 'completionYear',
            order: 'DESC',
            limit: -1
        };

        Logger.debug('-Prometheus.Routes.App.User::model()');

        return hashSettled({
            user: _self.store.query('user', _userOptions),
            skills: _self.store.query('userskill', _skillOptions),
            identities: _self.store.query('useridentity', _identityOptions),
            qualifications: _self.store.query('userqualification', _qualificationOptions)
        }).then((results) => {
            return extractHashSettled(results, 'user');
        }).catch((error) => {
            _self.errorManager.handleError(error, {
                moduleName: 'user'
            });
        });
    }

    /**
     * The setupController hook.
     *
     * @method setupController
     * @param {Prometheus.Controllers.User} controller The controller object for this route
     * @private
     */
    setupController(controller, model) {
        Logger.debug('+Prometheus.Routes.App.User::setupController()');

        const user = objectAt(model.user, 0);
        const skills = toArray(model.skills);
        const identities = toArray(model.identities);
        const qualifications = toArray(model.qualifications);

        pushRecords(user.skills, skills);
        pushRecords(user.identities, identities);
        pushRecords(user.qualifications, qualifications);

        controller.set('model', user);
        this.controllerFor('app.user').selectedUserId = String(user.id);
        this.breadcrumb.setTitle(this.routeName, user.get('name'));

        Logger.debug('-Prometheus.Routes.App.User::setupController()');
    }
}
