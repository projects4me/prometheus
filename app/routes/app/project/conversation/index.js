/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import App from 'prometheus/routes/app';
import { arrangeConversations } from 'prometheus/utils/conversation/list-options';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * The route of the threads without a selected thread: it opens the thread of an old `?c_id=` link, else, beside the list on a
 * desktop, the first thread of the list. On a phone, or when nothing matches, does it stay, and the outlet says no thread is open.
 *
 * @class Index
 * @namespace Prometheus.Routes
 * @module App.Project.Conversation
 * @extends App
 */
export default class AppProjectConversationIndexRoute extends App {
    /**
     * Tells the phone from the desktop: up to 860px the split view shows one pane, and the index shows the list, not
     * the first thread
     *
     * @property viewport
     * @type Prometheus.Services.ViewportService
     * @public
     */
    @service viewport;

    /**
     * Replaces this route with the page of the thread named by `c_id`, else of the first listed thread
     *
     * @method redirect
     * @private
     */
    redirect() {
        let layout = this.modelFor('app.project.conversation');
        let cId = this.paramsFor('app.project.conversation').c_id;
        if (cId) {
            return this.router.replaceWith('app.project.conversation.page', cId, { queryParams: { c_id: null } });
        }
        if (this.viewport.isTablet) {
            return;
        }
        let records = toArray(layout?.firstPage?.records);
        let first = arrangeConversations(records, { group: layout?.values?.group, milestones: layout?.milestones ?? {} }).at(0);
        if (first) {
            return this.router.replaceWith('app.project.conversation.page', first.id);
        }
    }

    /**
     * Clears the selection in the thread browser
     *
     * @method setupController
     * @private
     */
    setupController() {
        this.controllerFor('app.project.conversation').selectedConversationId = null;
        this.controllerFor('app.project.conversation').phonePane = 'list';
        this.controllerFor('app.project.conversation').pageController = null;
    }
}
