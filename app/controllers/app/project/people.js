/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import ProjectRelated from 'prometheus/controllers/prometheus/projectrelated';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import ListLoader from 'prometheus/utils/state/list-loader';
import UrlState from 'prometheus/utils/state/url-state';
import { PEOPLE_PAGE_SIZE, buildPeopleListRequest } from 'prometheus/utils/chat/people-list';
import { buildPeopleSearchRequest, matchThreads, matchPeople } from 'prometheus/utils/chat/people-search';

export const SEARCH_PARAMS = {
    q: { default: '', type: 'string' }
};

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

    /**
     * @property router
     * @type Ember.Service
     */
    @service router;

    /**
     * @property currentUser
     * @type Ember.Service
     */
    @service currentUser;

    /**
     * @property agentDirectory
     * @type Ember.Service
     */
    @service agentDirectory;

    /**
     * @property hermes
     * @type Ember.Service
     */
    @service hermes;

    hermesDisposer = null;

    queryParams = ['page', 'q'];

    /**
     * The search term, kept in the URL
     *
     * @property q
     * @type String
     */
    @tracked q = '';

    /**
     * All the chat rooms of the user in the project, loaded for the search
     *
     * @property searchRooms
     * @type Array
     */
    @tracked searchRooms = [];

    /**
     * The index of the highlighted search result, across both sections
     *
     * @property activeIndex
     * @type Number
     */
    @tracked activeIndex = 0;

    @tracked searchRoomsLoaded = false;

    /**
     * Whether the rooms of the search are being loaded
     *
     * @property searchLoading
     * @type Boolean
     */
    @tracked searchLoading = false;
    searchRequest = 0;

    /**
     * The project members, set by the route
     *
     * @property members
     * @type Array
     */
    @tracked members = [];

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

    /**
     * Whether the New group dialog is open
     *
     * @property showNewGroup
     * @type Boolean
     */
    @tracked showNewGroup = false;

    /**
     * The controller of the open thread, set by the thread route; the Details pane shows its room and tags
     *
     * @property threadController
     * @type Controller
     */
    @tracked threadController = null;

    pageSize = PEOPLE_PAGE_SIZE;

    constructor() {
        super(...arguments);
        this.urlState = new UrlState(this, { schema: SEARCH_PARAMS, routeName: 'app.project.people' });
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
     * Whether a search is going on
     *
     * @property isSearching
     * @type Boolean
     */
    get isSearching() {
        return this.q.trim() !== '';
    }

    /**
     * Whether the results are not ready yet: the rooms are not loaded or being loaded (the input is debounced, so the
     * term can be set before the load starts)
     *
     * @property searchPending
     * @type Boolean
     */
    get searchPending() {
        return this.searchLoading || !this.searchRoomsLoaded;
    }

    /**
     * The user's threads that match the search
     *
     * @property threadMatches
     * @type Array
     */
    get threadMatches() {
        return matchThreads(this.searchRooms, this.q);
    }

    /**
     * The people the user can start a thread with that match the search
     *
     * @property peopleMatches
     * @type Array
     */
    get peopleMatches() {
        return matchPeople(this.members, this.searchRooms, this.q, {
            currentUserId: this.currentUser.user?.id,
            isAgent: user => this.agentDirectory.isAgent(user.id, user.type)
        });
    }

    /**
     * The results in the order of the keyboard: the threads, then the people
     *
     * @property results
     * @type Array
     */
    get results() {
        return [
            ...this.threadMatches.map(room => ({ kind: 'thread', record: room })),
            ...this.peopleMatches.map(user => ({ kind: 'person', record: user }))
        ];
    }

    /**
     * The id of the highlighted thread, if the highlight is on a thread
     *
     * @property activeThreadId
     * @type String
     */
    get activeThreadId() {
        let active = this.results[this.activeIndex];
        return active?.kind === 'thread' ? active.record.id : null;
    }

    /**
     * The id of the highlighted person, if the highlight is on a person
     *
     * @property activePersonId
     * @type String
     */
    get activePersonId() {
        let active = this.results[this.activeIndex];
        return active?.kind === 'person' ? active.record.id : null;
    }

    /**
     * Whether a result row holds the keyboard highlight
     *
     * @method isActiveResult
     * @param {String} kind `thread` or `person`
     * @param {Object} record
     * @return {Boolean}
     */
    @action
    isActiveResult(kind, record) {
        let id = kind === 'thread' ? this.activeThreadId : this.activePersonId;
        return id !== null && id === record.id;
    }

    /**
     * Loads all the user's rooms of the project once a search starts
     *
     * @method loadSearchRooms
     */
    async loadSearchRooms() {
        this.searchRoomsLoaded = true;
        this.searchLoading = true;
        let projectId = this.trackedProject.getProjectId();
        let request = ++this.searchRequest;
        try {
            let rooms = await this.store.query('chatroom', buildPeopleSearchRequest(projectId));
            if (this.isDestroying || this.isDestroyed || request !== this.searchRequest) return;
            this.searchRooms = rooms.slice();
        } catch {
            if (this.isDestroying || this.isDestroyed || request !== this.searchRequest) return;
            this.searchRooms = this.rooms.slice();
            // retry on the next search instead of keeping the current page's rooms for good
            this.searchRoomsLoaded = false;
        } finally {
            if (!this.isDestroying && !this.isDestroyed && request === this.searchRequest) this.searchLoading = false;
        }
    }

    /**
     * @method setSearch
     * @param {String} term
     */
    @action
    setSearch(term) {
        // the input is bound two-way to `q`, so the value may already be set: load by whether the rooms are loaded
        this.urlState.set({ q: term ?? '' });
        this.activeIndex = 0;
        if (!this.isSearching) {
            this.searchRoomsLoaded = false;
            this.refreshStaleList();
        }
        if (this.isSearching && !this.searchRoomsLoaded) {
            this.loadSearchRooms();
        }
    }

    /**
     * Drops the loaded search rooms and the highlight (the route calls it when the screen is left)
     *
     * @method resetSearch
     */
    resetSearch() {
        this.searchRooms = [];
        this.searchRoomsLoaded = false;
        this.searchRequest++;
        this.searchLoading = false;
        this.activeIndex = 0;
        this.listStale = false;
    }

    /**
     * @method clearSearch
     */
    @action
    clearSearch() {
        this.urlState.set({ q: '' });
        this.searchRoomsLoaded = false;
        this.activeIndex = 0;
        this.refreshStaleList();
    }

    /**
     * Rooms created or moved during a search leave the list behind; it is loaded again (page 1) once the search ends
     *
     * @property listStale
     * @type Boolean
     * @private
     */
    listStale = false;

    /**
     * @method refreshStaleList
     * @private
     */
    refreshStaleList() {
        if (!this.listStale) return;
        this.listStale = false;
        this.page = 1;
        Promise.resolve(this.peopleList.run({ page: 1 })).catch(() => {
            // keep the list marked stale so the next end of a search tries again
            if (!this.isDestroying && !this.isDestroyed) this.listStale = true;
        });
    }

    /**
     * A thread was started from the draft: it shows at the top of the list, also when a search hides the list
     *
     * @method roomStarted
     * @param {Prometheus.Models.Chatroom} room
     */
    roomStarted(room) {
        if (this.isSearching) this.listStale = true;
        if (this.page === 1) this.peopleList.promote(room);
    }

    /**
     * Arrow keys move the highlight, Enter opens the highlighted result, Escape clears
     *
     * @method searchKeydown
     * @param {KeyboardEvent} event
     */
    @action
    searchKeydown(event) {
        let count = this.results.length;
        if (event.key === 'ArrowDown' && count) {
            event.preventDefault();
            this.activeIndex = (this.activeIndex + 1) % count;
        } else if (event.key === 'ArrowUp' && count) {
            event.preventDefault();
            this.activeIndex = (this.activeIndex - 1 + count) % count;
        } else if (event.key === 'Enter' && !event.isComposing) {
            let active = this.results[this.activeIndex];
            if (!active) return;
            event.preventDefault();
            if (active.kind === 'thread') {
                this.router.transitionTo('app.project.people.thread', active.record.id);
            } else {
                this.router.transitionTo('app.project.people.new', active.record.id);
            }
        } else if (event.key === 'Escape' && this.isSearching) {
            this.clearSearch();
        }
    }

    /**
     * @method openNewGroup
     */
    @action
    openNewGroup() {
        this.showNewGroup = true;
    }

    /**
     * @method closeNewGroup
     */
    @action
    closeNewGroup() {
        this.showNewGroup = false;
    }

    /**
     * Opens the group that was created and refreshes the list to show it
     *
     * @method groupCreated
     * @param {Prometheus.Models.Chatroom} room
     */
    @action
    async groupCreated(room) {
        this.showNewGroup = false;
        this.page = 1;
        try {
            await this.peopleList.run({ page: 1 });
        } catch {
            // the group is saved; open it even if the list refresh failed
        }
        if (this.isDestroying || this.isDestroyed) return;
        await this.router.transitionTo('app.project.people.thread', room.id);
    }

    /**
     * The pane phones show: the list on the index route, the thread on a thread or a new draft. The routes set it.
     *
     * @property phonePane
     * @type String
     */
    @tracked phonePane = 'list';

    /**
     * The phone collapse button: shows the main pane (the opposite of the back button)
     *
     * @method showPhonePane
     * @param {String} key the pane to show
     * @public
     */
    @action
    showPhonePane(key) {
        this.phonePane = key;
    }

    /**
     * The phone back button: goes to the index route, keeping the search and the page of the list
     *
     * @method showList
     */
    @action
    showList() {
        this.router.transitionTo('app.project.people.index', { queryParams: { q: this.q, page: this.page } });
    }

    /**
     * After you left a group: refreshes the list and goes back to it
     *
     * @method groupLeft
     */
    @action
    async groupLeft() {
        this.page = 1;
        try {
            await this.peopleList.run({ page: 1 });
        } catch {
            // you left the group; go back to the list even if the refresh failed
        }
        if (this.isDestroying || this.isDestroyed) return;
        await this.router.transitionTo('app.project.people.index');
    }

    /**
     * Shows the page the route loaded
     *
     * @method showFirstPage
     * @param {Object} values
     * @param {Object} firstPage `{ records }` or `{ error }`
     */
    showFirstPage(values, firstPage) {
        this.searchRoomsLoaded = false;
        if (this.isSearching) this.loadSearchRooms();
        if (firstPage?.error) {
            this.peopleList.run(values);
            return;
        }
        this.peopleList.seed(firstPage?.records, values);
    }

    /**
     * Registers the thread events of the current user's scope; the route calls it when the screen is entered
     *
     * @method startLive
     */
    startLive() {
        this.stopLive();
        let userId = this.currentUser.user?.id;
        if (!userId) return;
        this.hermesDisposer = this.hermes.register(this, `user:${userId}`, {
            'chatroom.created': envelope => this.handleRoomCreated(envelope),
            'chatroom.updated': envelope => this.handleRoomUpdated(envelope),
            'chatroom.comment.created': envelope => this.handleRoomMessage(envelope)
        });
    }

    /**
     * @method stopLive
     */
    stopLive() {
        this.hermesDisposer?.();
        this.hermesDisposer = null;
    }

    /**
     * A thread was created or you were added to a group: it shows at the top of the first page. Other projects'
     * threads are ignored.
     *
     * @method handleRoomCreated
     * @param {Object} envelope
     */
    async handleRoomCreated(envelope) {
        let projectId = this.trackedProject.getProjectId();
        let changes = envelope.changes ?? {};
        if (String(changes.projectId) !== String(projectId)) return;
        let room = await this.loadRoom(envelope.resource.id, projectId);
        if (!room || this.isDestroying || this.isDestroyed) return;
        this.searchRoomsLoaded = false;
        if (this.isSearching) {
            this.listStale = true;
            this.loadSearchRooms();
        }
        if (this.page === 1 && !this.isSearching) this.peopleList.promote(room);
    }

    /**
     * Applies the changed fields (the group name, the linked issue) to the room when it is known
     *
     * @method handleRoomUpdated
     * @param {Object} envelope
     */
    handleRoomUpdated(envelope) {
        let room = this.store.peekRecord('chatroom', envelope.resource.id);
        if (!room || !envelope.changes) return;
        let { subject, issueId } = envelope.changes;
        let fields = {};
        if (subject !== undefined) fields.subject = subject;
        if (issueId !== undefined) fields.issueId = issueId;
        room.setProperties(fields);
    }

    /**
     * A message arrived in a thread: its row moves to the top. A thread that is not loaded yet is fetched, which
     * also ignores the threads of other projects.
     *
     * @method handleRoomMessage
     * @param {Object} envelope
     */
    async handleRoomMessage(envelope) {
        let roomId = envelope.changes?.relatedId;
        if (!roomId || envelope.changes.relatedTo !== 'chatrooms') return;
        let room = this.store.peekRecord('chatroom', roomId);
        if (!room) room = await this.loadRoom(roomId, this.trackedProject.getProjectId());
        if (!room || this.isDestroying || this.isDestroyed) return;
        if (envelope.changes.dateCreated) room.dateModified = envelope.changes.dateCreated;
        if (this.isSearching) this.listStale = true;
        if (this.page === 1 && !this.isSearching) this.peopleList.promote(room);
    }

    /**
     * Loads one room of the project with what a row shows
     *
     * @method loadRoom
     * @param {String} roomId
     * @param {String} projectId
     * @returns {Promise<Prometheus.Models.Chatroom|null>}
     */
    async loadRoom(roomId, projectId) {
        try {
            let rooms = await this.store.query('chatroom', {
                query: `((Chatroom.id : ${roomId}) AND (Chatroom.projectId : ${projectId}))`,
                rels: 'directUser,conversers',
                limit: -1
            });
            if (this.isDestroying || this.isDestroyed) return null;
            return rooms.slice().find(room => String(room.id) === String(roomId)) ?? null;
        } catch {
            return null;
        }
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
