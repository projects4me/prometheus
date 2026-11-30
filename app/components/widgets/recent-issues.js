/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import WidgetsComponent from '../widgets';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import * as dates from 'prometheus/utils/date';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * A widget component that displays recent issues in a table format.
 * This component extends the base WidgetsComponent and provides functionality
 * to display and filter recent issue data.
 *
 * @class WidgetsRecentIssuesComponent
 * @extends WidgetsComponent
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class WidgetsRecentIssuesComponent extends WidgetsComponent {
	/**
	 * The role of each column in the table (see AppUi::DataTable), by column key.
	 *
	 * @property columnRoles
	 * @type {Object}
	 * @public
	 */
	columnRoles = { issueNumber: 'opt', subject: 'main', 'project.name': 'opt', startDate: 'opt', endDate: 'end' };

	
	/**
	 * The filtered data based on search criteria
	 * @property filteredData
	 * @type {Array}
	 * @public
	 */
	@tracked filteredData = this.args.data || [];

	/**
	 * The original data before any filtering is applied
	 * @property originalData
	 * @type {Array}
	 * @public
	 */
	@tracked originalData = this.args.data || [];

	/**
	 * Handles the search functionality for the recent issues table
	 * Updates the filteredData property with the filtered results from the table component
	 * 
	 * @method handleSearch
	 * @param {string} query - The search query
	 * @param {Array} filteredDataByTableComponent - The filtered data from the table component
	 * @public
	 * @action
	 */
	@action
	handleSearch(query, filteredDataByTableComponent) {
		this.filteredData = filteredDataByTableComponent;
	}

	/**
	 * The filters for the recent issues widget.
	 * @property filters
	 * @type {Array}
	 * @public
	 */
	get filters() {
		let filters = this.args.widgetSettings.filters || [];
		if (filters.length === 0) {
			return [];
		}
		return filters.map(filter => {
			return {
				name: filter,
				label: this.intl.t(`views.app.widgets.recentIssues.filters.${filter}`)
			}
		});
	}

	/**
	 * The filter callbacks for the recent issues widget.
	 * @property filterCallbacks
	 * @type {Object}
	 * @public
	 */
	get filterCallbacks() {
		return {
			'assignedToMe': this.filterAssignedToMe,
			'inProgressIssues': this.filterInProgressIssues
		};
	}

	/**
	 * Filter callback for issues assigned to the current user
	 * @method filterAssignedToMe
	 * @param {Array} data - The data to filter
	 * @returns {Array} - The filtered data
	 * @public
	 * @action
	 */
	@action
	filterAssignedToMe(data) {
		let currentUser = this.args.currentUser.user;
		return data.filter(item => item.assignee === currentUser.id);
	}
	
	/**
	 * Filter callback for in-progress issues
	 * @method filterInProgressIssues
	 * @param {Array} data - The data to filter
	 * @returns {Array} - The filtered data
	 * @public
	 * @action
	 */
	@action
	filterInProgressIssues(data) {
		return data.filter(item => item.status === 'in_progress');
	}

	/**
	 * Sets the filtered data
	 * @method setData
	 * @param {Array} data - The data to set
	 * @public
	 * @action
	 */
	@action
	setData(data) {
		this.filteredData = data;
	}

	/**
	 * Refreshes the widget by re-fetching issues from the beginning using
	 * the original widget options. Resets filtered and original data.
	 *
	 * @method refresh
	 * @public
	 * @action
	 */
	@action
	async refresh() {
		let issueOptions = this.baseOptions();
		let query = issueOptions.query;
		let matches = query.match(/\([^()]+\)/g);
		let now = dates.format(dates.now(), 'YYYY-MM-DD HH:mm:ss', { zone: 'UTC' });
		let updatedQuery = `(${matches[0]} AND (Issue.dateModified <: ${now}))`;
		issueOptions.query = updatedQuery;
		let issues = await this.store.query('issue', issueOptions);
		this.originalData = issues;
		this.filteredData = issues;
	}

	/**
	 * Loads more issues.
	 * 
	 * @method onLoadMore
	 * @public
	 * @action
	 */
	@action 
	async onLoadMore(paginationInfo = {}, activeFilters) {
		let issueOptions = this.baseOptions();
		issueOptions.page = paginationInfo.page;
		issueOptions.limit = paginationInfo.pageSize;
		let issues = await this.store.query('issue', issueOptions);
		let filteredIssues = this.reApplyFilters(issues, activeFilters);
		this.filteredData = [...toArray(this.filteredData), ...filteredIssues];
		this.originalData = [...toArray(this.originalData), ...toArray(issues)];

		// return OG issues list got from API
		return {
			items: issues
		};
	}

	/**
	 * Reapplies the filters to the data
	 * @method reApplyFilters
	 * @param {Array} data - The data to reapply the filters to
	 * @param {Array} activeFilters - The active filters
	 * @returns {Array} - The filtered data
	 */
	@action
	reApplyFilters(data, activeFilters) {
		let issues = [...toArray(data)];

		activeFilters?.forEach(filter => {
			const filterCallback = this.filterCallbacks[filter];
			if(filterCallback) {
				issues = filterCallback(issues);
			}
		});
		return issues;
	}
}
