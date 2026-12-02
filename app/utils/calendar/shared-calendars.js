/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import AsyncResource from 'prometheus/utils/state/async-resource';
import { toArray } from 'prometheus/utils/array/to-array';
import { calendarEvents } from 'prometheus/utils/calendar/events';
import { issueRangeQuery, workspaceProjectByCodeQuery } from 'prometheus/utils/calendar/queries';

/**
 * The shared calendars of the calendar page: the issues of the visible range of each ticked project of the
 * workspace. Nothing loads for a project until it is ticked; each ticked project gets its own range query (the
 * active search ANDed in) and its own error, so one failing project never fails the others or the page. Unticking
 * a project drops its events and any load still running.
 *
 * ```javascript
 * this.shared = new SharedCalendars({ store: this.store, owner: this });
 * this.shared.remember(projects);
 * this.shared.sync(['AGAIA'], { workspaceId, first, last, search });
 * this.shared.events; // read-only events of the ticked projects
 * ```
 *
 * @class SharedCalendars
 * @namespace Prometheus.Utils.Calendar
 * @module Utils.Calendar
 */
export default class SharedCalendars {
	/**
	 * The load of each ticked project, by project code.
	 *
	 * @property resources
	 * @type Map
	 * @private
	 */
	@tracked resources = new Map();

	/**
	 * The projects met so far (`{ id, name, code }`), by project code, so a ticked project on the list's loaded
	 * page needs no lookup.
	 *
	 * @property projects
	 * @type Map
	 * @private
	 */
	projects = new Map();

	/**
	 * @constructor
	 * @param {Object} options
	 * @param {Object} options.store the Ember Data store
	 * @param {Object} [options.owner] the controller that owns the calendars; no writes once it is destroyed
	 * @param {Function} [options.onError] called with the error of a failed load (an expired session, say)
	 */
	constructor({ store, owner, onError } = {}) {
		this.store = store;
		this.owner = owner;
		this.onError = onError;
	}

	/**
	 * The project codes that are ticked, in order.
	 *
	 * @property codes
	 * @type Array
	 */
	get codes() {
		return [...this.resources.keys()];
	}

	/**
	 * The read-only events of every ticked project that loaded.
	 *
	 * @property events
	 * @type Array
	 */
	get events() {
		let events = [];
		for (let resource of this.resources.values()) {
			let value = resource.value;
			if (value) {
				events.push(...calendarEvents({ issues: value.issues }, { projectCode: value.project.code, projectName: value.project.name, shared: true }));
			}
		}
		return events;
	}

	/**
	 * Whether a ticked project is loading.
	 *
	 * @property isLoading
	 * @type Boolean
	 */
	get isLoading() {
		return [...this.resources.values()].some((resource) => resource.isLoading);
	}

	/**
	 * The codes of the ticked projects whose newest load failed.
	 *
	 * @property failedCodes
	 * @type Array
	 */
	get failedCodes() {
		return [...this.resources.entries()].filter(([, resource]) => resource.error).map(([code]) => code);
	}

	/**
	 * The project of a code met so far, or null.
	 *
	 * @method projectOf
	 * @param {String} code
	 * @return {Object|null} `{ id, name, code }`
	 */
	projectOf(code) {
		return this.projects.get(String(code ?? '').toUpperCase()) ?? null;
	}

	/**
	 * Keeps projects of the workspace, so ticking them needs no lookup.
	 *
	 * @method remember
	 * @param {Array} projects project records or `{ id, name, shortCode }`
	 */
	remember(projects) {
		for (let project of toArray(projects ?? [])) {
			let code = String(project?.shortCode ?? '').toUpperCase();
			if (code && project.id) {
				this.projects.set(code, { id: String(project.id), name: project.name ?? code, code });
			}
		}
	}

	/**
	 * Loads the visible range of each ticked project and drops the unticked ones. A project whose newest load
	 * already covers the same range and search, and did not fail, is not loaded again.
	 *
	 * @method sync
	 * @param {Array} codes the ticked project codes
	 * @param {Object} request `{ workspaceId, first, last, search }`
	 */
	sync(codes, { workspaceId, first, last, search }) {
		let next = new Map();
		for (let code of codes ?? []) {
			let resource = this.resources.get(code) ?? new AsyncResource({ owner: this.owner, load: (params) => this.load(params) });
			next.set(code, resource);
			let params = { code, workspaceId, first, last, search: search ?? '' };
			if (!resource.hasParams || resource.error || !sameParams(resource.params, params)) {
				resource.run(params);
			}
		}
		for (let [code, resource] of this.resources) {
			if (!next.has(code)) {
				resource.reset();
			}
		}
		this.resources = next;
	}

	/**
	 * Loads one ticked project again after an error.
	 *
	 * @method retry
	 * @param {String} code
	 * @return {Promise}
	 */
	retry(code) {
		return this.resources.get(code)?.retry() ?? Promise.resolve(undefined);
	}

	/**
	 * Drops every ticked project and any load still running.
	 *
	 * @method reset
	 */
	reset() {
		for (let resource of this.resources.values()) {
			resource.reset();
		}
		this.resources = new Map();
	}

	/**
	 * Loads the range's issues of one project: its id comes from the list, or from a lookup by code in the
	 * workspace. A project the user can't read fails here.
	 *
	 * @method load
	 * @param {Object} params `{ code, workspaceId, first, last, search }`
	 * @return {Promise<Object>} `{ project, issues }`
	 * @private
	 */
	async load({ code, workspaceId, first, last, search }) {
		try {
			let project = this.projectOf(code) ?? (await this.lookUp(code, workspaceId));
			if (!project) {
				throw new Error(`No readable project ${code} in the workspace`);
			}
			let issues = await this.store.query('issue', issueRangeQuery(project.id, { first, last }, search));
			return { project, issues: toArray(issues) };
		} catch (error) {
			this.onError?.(error);
			throw error;
		}
	}

	/**
	 * Finds the project of a code in the workspace, and keeps it.
	 *
	 * @method lookUp
	 * @param {String} code
	 * @param {String} workspaceId
	 * @return {Promise<Object|null>}
	 * @private
	 */
	async lookUp(code, workspaceId) {
		if (!workspaceId) {
			return null;
		}
		let found = toArray(await this.store.query('project', workspaceProjectByCodeQuery(workspaceId, code)));
		this.remember(found.filter((project) => String(project.shortCode ?? '').toUpperCase() === code));
		return this.projectOf(code);
	}
}

/**
 * Whether two loads ask for the same project, workspace, range and search.
 */
function sameParams(a, b) {
	return Boolean(a) && a.code === b.code && a.workspaceId === b.workspaceId && a.first === b.first && a.last === b.last && a.search === b.search;
}
