/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ProjectRelated from 'prometheus/controllers/prometheus/projectrelated';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import ListLoader from 'prometheus/utils/state/list-loader';
import { PEOPLE_PAGE_SIZE, buildPeopleListRequest } from 'prometheus/utils/chat/people-list';

/**
 * The controller of the people threads: the paged list of the user's direct and group chat rooms
 *
 * @class People
 * @namespace Prometheus.Controllers
 * @module App.Project
 * @extends ProjectRelated
 */
export default class AppProjectPeopleController extends ProjectRelated {
    /**
     * @property store
     * @type Ember.Service
     */
    @service store;

    /**
     * @property trackedProject
     * @type Ember.Service
     */
    @service trackedProject;

    queryParams = ['page'];

    /**
     * The current page of the list
     *
     * @property page
     * @type Number
     */
    @tracked page = 1;

    /**
     * The person whose new thread is being drafted; the list shows them at the top as the new thread
     *
     * @property draftUser
     * @type Prometheus.Models.User
     */
    @tracked draftUser = null;

    pageSize = PEOPLE_PAGE_SIZE;

    constructor() {
        super(...arguments);
        this.peopleList = new ListLoader({
            store: this.store,
            modelName: 'chatroom',
            pageSize: this.pageSize,
            owner: this,
            buildRequest: values => buildPeopleListRequest(this.trackedProject.getProjectId(), values)
        });
    }

    /**
     * The chat rooms of the current page
     *
     * @property rooms
     * @type Array
     */
    get rooms() {
        return this.peopleList.items;
    }

    /**
     * Shows the page the route loaded
     *
     * @method showFirstPage
     * @param {Object} values
     * @param {Object} firstPage `{ records }` or `{ error }`
     */
    showFirstPage(values, firstPage) {
        if (firstPage?.error) {
            this.peopleList.run(values);
            return;
        }
        this.peopleList.seed(firstPage?.records, values);
    }

    /**
     * @method changePage
     * @param {Number} page
     */
    @action
    changePage(page) {
        this.page = page;
        this.peopleList.run({ page });
    }

    /**
     * @method refreshList
     */
    @action
    refreshList() {
        this.peopleList.retry();
    }
}
